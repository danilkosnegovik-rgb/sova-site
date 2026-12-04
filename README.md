# С·О·В·А — Клининговый сервис (СПб и ЛО)

Статический сайт клинингового сервиса **С·О·В·А** (`sovakliningspb.ru`) с админ-панелью (WebP-конвертер, галерея работ, редактор текстов/цен), локальными шрифтами `Onest + Manrope`, модалками на вкладках и онлайн-калькулятором без сбора ПДн.

- **Боевой домен (Sprinthost):** `https://sovakliningspb.ru/` (папка `/home/a1324928/domains/sovakliningspb.ru/public_html/`)
- **Тестовый предпросмотр (GitHub Pages):** `https://danilkosnegovik-rgb.github.io/sova-site/`
- **Локальная папка на ПК:** `E:\КЛИНИНГ\sova-site`

## Памятка для любого нового ИИ-агента
1. **Сначала прочитай [AGENTS.md](./AGENTS.md)** — там жёсткие правила: рабочий код не трогать, логотип (`assets/owl.png`, `assets/hero.webp`) и написание `С·О·В·А` не менять, не смешивать с ICT (`Clining`) и калькулятором (`sova-test`), не коммитить `.env` и токены.
2. Все пути в проекте **относительные** (`assets/...`, `premium.css`, `works.json`) — это позволяет сайту работать одинаково и локально, и на GitHub Pages, и на Sprinthost. Не заменять на корневые `/assets/...` без причины.
3. Автовыкладка по FTP намеренно **не подключена** ради безопасности. Боевой хостинг обновляется владельцем вручную через чистый ZIP-архив.

## Структура проекта
- `index.html`, `refresh.css`, `premium.css`, `fonts.css`, `gallery.js`, `services.js`, `motion-calc.js`, `works.json` — основной сайт.
- `assets/` — фото (`.webp`), оптимизированные видео (`.mp4` с `faststart`), логотип `owl.png`, локальные шрифты `Onest` и `Manrope` (`.woff2`).
- `admin.html`, `admin/admin.css`, `admin/admin.js`, `admin/api/*.php` — админ-панель и PHP-обработчики для Sprinthost.
- `server.py` — локальный Python-сервер для редактирования и проверки на ПК.
- `make-hosting-zip.ps1` — скрипт сборки чистого ZIP-архива для заливки на Sprinthost.
- `.env` — логин и PBKDF2-SHA256 хеш пароля админки (в `.gitignore`, в Git не попадает!).

## Локальный запуск
```powershell
cd "E:\КЛИНИНГ\sova-site"
python server.py
```
- Сайт: `http://127.0.0.1:8080/`
- Админка: `http://127.0.0.1:8080/admin.html`

## Сборка архива и заливка на Sprinthost
1. Запустите в PowerShell:
   ```powershell
   cd "E:\КЛИНИНГ\sova-site"
   powershell -ExecutionPolicy Bypass -File .\make-hosting-zip.ps1
   ```
   Скрипт создаст чистый архив `E:\КЛИНИНГ\SOVA-Sprinthost-ready.zip` (без `.git`, `.backups`, `server.py`, `AGENTS.md`, но с вашим `.env` и `.htaccess`).
2. Зайдите в панель Sprinthost → Файловый менеджер → `/home/a1324928/domains/sovakliningspb.ru/public_html/`.
3. Загрузите `SOVA-Sprinthost-ready.zip` и нажмите **Распаковать** с заменой файлов, затем удалите сам `.zip` файл из `public_html`.
