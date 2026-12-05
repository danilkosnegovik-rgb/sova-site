#!/usr/bin/env python3
"""
Локальный сервер для сайта С·О·В·А (Клининговый сервис).
Обеспечивает:
- отдачу статических файлов сайта;
- строгую блокировку HTTP-доступа к .env, .git, .backups, .agents и служебным файлам;
- защищённую авторизацию по логину и паролю из .env (challenge-response PBKDF2-SHA256 + HMAC-SHA256 + HttpOnly cookie);
- смену логина и пароля с перезаписью .env;
- загрузку WebP-фотографий в assets/, сохранение works.json и безопасное сохранение index.html с автобэкапом.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import shutil
import time
from datetime import datetime
from email.parser import BytesParser
from email.policy import default as email_default_policy
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_PATH = os.path.join(ROOT_DIR, '.env')
ASSETS_DIR = os.path.join(ROOT_DIR, 'assets')
WORKS_JSON_PATH = os.path.join(ROOT_DIR, 'works.json')
INDEX_HTML_PATH = os.path.join(ROOT_DIR, 'index.html')
BACKUPS_DIR = os.path.join(ROOT_DIR, '.backups')

BLOCKED_PREFIXES = (
    '/.env',
    '/.git',
    '/.agents',
    '/.backups',
    '/server.py',
    '/AGENTS.md',
    '/admin/api/env.php',
    '/admin/api/config.',
)

NONCES = {}
SESSIONS = {}


def load_env():
    data = {}
    if not os.path.isfile(ENV_PATH):
        return data
    with open(ENV_PATH, 'r', encoding='utf-8') as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            k, v = line.split('=', 1)
            data[k.strip()] = v.strip().strip('"').strip("'")
    return data


def save_env(updates):
    data = load_env()
    for k, v in updates.items():
        data[k] = str(v).replace('\r', '').replace('\n', '')
    lines = [
        '# SOVA Admin Credentials (stored as salted PBKDF2-SHA256 hash)',
        '# Managed automatically via Admin Panel or edited manually',
    ]
    for k, v in data.items():
        lines.append(f'{k}={v}')
    with open(ENV_PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')


def parse_pbkdf2(encoded):
    parts = encoded.split('$')
    if len(parts) != 4 or parts[0] != 'pbkdf2_sha256':
        return None
    return {
        'iterations': int(parts[1]),
        'salt': parts[2],
        'hash': parts[3].lower(),
    }


def make_pbkdf2_hash(password, iterations=120000):
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), iterations)
    return f'pbkdf2_sha256${iterations}${salt}${dk.hex()}'


def ensure_default_env():
    env = load_env()
    if not env.get('ADMIN_LOGIN') or not parse_pbkdf2(env.get('ADMIN_PASSWORD_HASH', '')):
        save_env({
            'ADMIN_LOGIN': env.get('ADMIN_LOGIN') or 'admin',
            'ADMIN_PASSWORD_HASH': make_pbkdf2_hash('SOVA-Admin-2026'),
            'ADMIN_SESSION_SECRET': env.get('ADMIN_SESSION_SECRET') or secrets.token_hex(32),
        })


def backup_file(file_path, prefix):
    if not os.path.isfile(file_path):
        return
    os.makedirs(BACKUPS_DIR, exist_ok=True)
    ext = os.path.splitext(file_path)[1].lstrip('.') or 'bak'
    stamp = datetime.now().strftime('%Y%m%d-%H%M%S')
    dst = os.path.join(BACKUPS_DIR, f'{prefix}-{stamp}.{ext}')
    shutil.copy2(file_path, dst)

    existing = sorted(
        f for f in os.listdir(BACKUPS_DIR)
        if f.startswith(f'{prefix}-') and f.endswith(f'.{ext}')
    )
    while len(existing) > 20:
        old = existing.pop(0)
        try:
            os.remove(os.path.join(BACKUPS_DIR, old))
        except OSError:
            pass


class SovaHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Отключаем агрессивное кеширование при локальном редактировании
        if not any(h[0].lower() == 'cache-control' for h in getattr(self, '_custom_headers', [])):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def send_json(self, status, payload, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False, indent=2).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self._custom_headers = [('Cache-Control', 'no-store')]
        super().end_headers()
        self.wfile.write(body)

    def get_session(self):
        cookie_hdr = self.headers.get('Cookie', '')
        if not cookie_hdr:
            return None
        c = SimpleCookie()
        try:
            c.load(cookie_hdr)
        except Exception:
            return None
        morsel = c.get('sova_session')
        if not morsel:
            return None
        sid = morsel.value
        sess = SESSIONS.get(sid)
        if not sess or sess['exp'] < time.time():
            SESSIONS.pop(sid, None)
            return None
        return sess

    def require_auth(self):
        sess = self.get_session()
        if not sess:
            self.send_json(401, {'ok': False, 'error': 'Требуется авторизация в админ-панели.'})
            return None
        return sess

    def is_blocked_path(self, path):
        norm = path.lower()
        return any(norm.startswith(p.lower()) for p in BLOCKED_PREFIXES)

    def do_GET(self):
        self._custom_headers = []
        parsed = urlparse(self.path)
        if self.is_blocked_path(parsed.path):
            self.send_json(403, {'ok': False, 'error': 'Access denied'})
            return

        if parsed.path == '/admin/api/auth.php':
            action = parse_qs(parsed.query).get('action', [''])[0]
            if action == 'session':
                sess = self.get_session()
                self.send_json(200, {
                    'ok': True,
                    'authenticated': bool(sess),
                    'login': sess['login'] if sess else '',
                })
                return
            if action == 'challenge':
                env = load_env()
                info = parse_pbkdf2(env.get('ADMIN_PASSWORD_HASH', ''))
                if not info:
                    self.send_json(500, {'ok': False, 'error': 'Файл .env не настроен.'})
                    return
                nonce = secrets.token_hex(24)
                NONCES[nonce] = time.time() + 120
                self.send_json(200, {
                    'ok': True,
                    'nonce': nonce,
                    'salt': info['salt'],
                    'iterations': info['iterations'],
                })
                return
            self.send_json(400, {'ok': False, 'error': 'Неизвестное действие'})
            return

        if parsed.path == '/admin/api/list-assets.php':
            if not self.require_auth():
                return
            items = []
            if os.path.isdir(ASSETS_DIR):
                for name in sorted(os.listdir(ASSETS_DIR)):
                    full = os.path.join(ASSETS_DIR, name)
                    if os.path.isfile(full):
                        st = os.stat(full)
                        items.append({
                            'name': name,
                            'path': f'/assets/{name}',
                            'size': st.st_size,
                            'mtime': int(st.st_mtime),
                        })
            self.send_json(200, {'ok': True, 'files': items})
            return

        super().do_GET()

    def do_POST(self):
        self._custom_headers = []
        parsed = urlparse(self.path)
        if parsed.path == '/admin/api/auth.php':
            self.handle_auth_post(parse_qs(parsed.query).get('action', [''])[0])
            return
        if parsed.path == '/admin/api/upload.php':
            self.handle_upload_post()
            return
        if parsed.path == '/admin/api/save-works.php':
            self.handle_save_works_post()
            return
        if parsed.path == '/admin/api/save-content.php':
            self.handle_save_content_post()
            return
        self.send_json(404, {'ok': False, 'error': 'Not found'})

    def read_json_body(self):
        length = int(self.headers.get('Content-Length', '0') or '0')
        raw = self.rfile.read(length) if length > 0 else b'{}'
        try:
            return json.loads(raw.decode('utf-8'))
        except Exception:
            return {}

    def verify_nonce_and_proof(self, nonce, proof, stored_login, stored_hash):
        exp = NONCES.pop(nonce, 0)
        if not exp or exp < time.time():
            return False, 'Сессия запроса устарела. Попробуйте ещё раз.'
        expected = hmac.new(
            stored_hash.encode('utf-8'),
            f'{nonce}:{stored_login}'.encode('utf-8'),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, proof.lower()):
            return False, 'Неверный логин или пароль.'
        return True, ''

    def handle_auth_post(self, action):
        env = load_env()
        stored_login = env.get('ADMIN_LOGIN', '')
        info = parse_pbkdf2(env.get('ADMIN_PASSWORD_HASH', ''))

        if action == 'login':
            body = self.read_json_body()
            login = str(body.get('login', '')).strip()
            nonce = str(body.get('nonce', ''))
            proof = str(body.get('proof', ''))
            if not info or not hmac.compare_digest(stored_login, login):
                NONCES.pop(nonce, None)
                self.send_json(401, {'ok': False, 'error': 'Неверный логин или пароль.'})
                return
            ok, err = self.verify_nonce_and_proof(nonce, proof, stored_login, info['hash'])
            if not ok:
                self.send_json(401, {'ok': False, 'error': err})
                return

            sid = secrets.token_hex(32)
            SESSIONS[sid] = {'login': stored_login, 'exp': time.time() + 12 * 3600}
            cookie = f'sova_session={sid}; Path=/; HttpOnly; SameSite=Strict'
            self.send_json(200, {'ok': True, 'login': stored_login}, [('Set-Cookie', cookie)])
            return

        if action == 'logout':
            cookie_hdr = self.headers.get('Cookie', '')
            if cookie_hdr:
                c = SimpleCookie()
                try:
                    c.load(cookie_hdr)
                    if 'sova_session' in c:
                        SESSIONS.pop(c['sova_session'].value, None)
                except Exception:
                    pass
            self.send_json(200, {'ok': True}, [('Set-Cookie', 'sova_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict')])
            return

        if action == 'change-credentials':
            sess = self.require_auth()
            if not sess:
                return
            body = self.read_json_body()
            nonce = str(body.get('nonce', ''))
            current_proof = str(body.get('currentProof', ''))
            new_login = str(body.get('newLogin', '')).strip()
            new_salt = str(body.get('newSalt', '')).strip()
            new_hash = str(body.get('newHash', '')).strip().lower()
            iterations = max(100000, int(body.get('iterations', 120000)))

            if not info:
                self.send_json(500, {'ok': False, 'error': 'Файл .env не настроен.'})
                return
            ok, err = self.verify_nonce_and_proof(nonce, current_proof, stored_login, info['hash'])
            if not ok:
                self.send_json(401, {'ok': False, 'error': 'Текущий пароль указан неверно.'})
                return
            if len(new_login) < 3 or not re.fullmatch(r'[a-f0-9]{32,64}', new_salt) or not re.fullmatch(r'[a-f0-9]{64}', new_hash):
                self.send_json(400, {'ok': False, 'error': 'Некорректные данные нового логина или хеша пароля.'})
                return

            encoded = f'pbkdf2_sha256${iterations}${new_salt}${new_hash}'
            save_env({
                'ADMIN_LOGIN': new_login,
                'ADMIN_PASSWORD_HASH': encoded,
                'ADMIN_SESSION_SECRET': env.get('ADMIN_SESSION_SECRET') or secrets.token_hex(32),
            })
            sess['login'] = new_login
            self.send_json(200, {'ok': True, 'login': new_login})
            return

        self.send_json(400, {'ok': False, 'error': 'Неизвестное действие'})

    def handle_upload_post(self):
        if not self.require_auth():
            return
        os.makedirs(ASSETS_DIR, exist_ok=True)
        ctype = self.headers.get('Content-Type', '')
        if 'multipart/form-data' not in ctype:
            self.send_json(400, {'ok': False, 'error': 'Ожидается multipart/form-data'})
            return

        length = int(self.headers.get('Content-Length', '0') or '0')
        if length > 55 * 1024 * 1024:
            self.send_json(400, {'ok': False, 'error': 'Файл превышает допустимый размер (55 МБ)'})
            return
        body = self.rfile.read(length)
        header_bytes = f'Content-Type: {ctype}\r\nMIME-Version: 1.0\r\n\r\n'.encode('utf-8')
        msg = BytesParser(policy=email_default_policy).parsebytes(header_bytes + body)

        fields = {}
        file_bytes = None
        file_name = None
        for part in msg.iter_parts():
            name = part.get_param('name', header='content-disposition')
            if not name:
                continue
            filename = part.get_filename()
            if filename:
                file_bytes = part.get_payload(decode=True)
                file_name = filename
            else:
                fields[name] = part.get_content()

        if file_bytes is None:
            self.send_json(400, {'ok': False, 'error': 'Файл не передан'})
            return

        raw_name = fields.get('filename') or file_name or 'photo'
        base = re.sub(r'[^a-zA-Z0-9_-]', '', os.path.splitext(raw_name)[0]) or f'photo-{int(time.time())}'
        keep_ext = fields.get('keepExtension') == '1'
        orig_ext = os.path.splitext(raw_name)[1].lstrip('.').lower()
        target_ext = orig_ext if (keep_ext and orig_ext in ('webp', 'png', 'jpg', 'jpeg', 'mp4', 'webm')) else 'webp'
        fname = f'{base}.{target_ext}'
        dst = os.path.join(ASSETS_DIR, fname)

        with open(dst, 'wb') as out:
            out.write(file_bytes)

        self.send_json(200, {'ok': True, 'path': f'/assets/{fname}', 'size': len(file_bytes)})

    def handle_save_works_post(self):
        if not self.require_auth():
            return
        decoded = self.read_json_body()
        if not isinstance(decoded, dict) or not isinstance(decoded.get('works'), list):
            self.send_json(400, {'ok': False, 'error': 'Некорректная структура works.json'})
            return
        backup_file(WORKS_JSON_PATH, 'works')
        with open(WORKS_JSON_PATH, 'w', encoding='utf-8') as f:
            json.dump(decoded, f, ensure_ascii=False, indent=2)
            f.write('\n')
        self.send_json(200, {'ok': True, 'count': len(decoded['works'])})

    def handle_save_content_post(self):
        if not self.require_auth():
            return
        body = self.read_json_body()
        html = body.get('html', '') if isinstance(body, dict) else ''
        if not isinstance(html, str) or len(html) < 5000 or '<!doctype html' not in html.lower() or '</html>' not in html.lower():
            self.send_json(400, {'ok': False, 'error': 'Некорректный HTML-документ index.html'})
            return
        backup_file(INDEX_HTML_PATH, 'index')
        with open(INDEX_HTML_PATH, 'w', encoding='utf-8', newline='') as f:
            f.write(html)
        self.send_json(200, {'ok': True, 'size': len(html.encode('utf-8'))})


if __name__ == '__main__':
    os.chdir(ROOT_DIR)
    ensure_default_env()
    host = os.environ.get('SOVA_HOST', '127.0.0.1')
    port = int(os.environ.get('SOVA_PORT', '8080'))
    server = ThreadingHTTPServer((host, port), SovaHandler)
    print(f'SOVA server running at http://{host}:{port}')
    print(f'Admin panel: http://{host}:{port}/admin.html')
    server.serve_forever()
