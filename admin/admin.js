'use strict';

/* ==================== STATE & CONFIG ==================== */

const PHOTO_SLOTS = [
  {
    id: 'hero',
    title: 'Главный баннер (ПК)',
    desc: 'Большое изображение справа на первом экране',
    targetFile: 'hero.webp',
    currentPath: '/assets/hero.webp',
    maxWidth: 1920,
    keepExtension: false
  },
  {
    id: 'hero-mobile',
    title: 'Главный баннер (Мобильный)',
    desc: 'Отображается на экранах до 780px. При сохранении можно перевести на WebP с обновлением index.html',
    targetFile: 'hero-mobile-centered.webp',
    currentPath: '/assets/hero-mobile-centered.png',
    htmlAttrReplace: { from: '/assets/hero-mobile-centered.png', to: '/assets/hero-mobile-centered.webp' },
    maxWidth: 1200,
    keepExtension: false
  },
  {
    id: 'care',
    title: 'Иллюстрация «Бережный подход»',
    desc: 'Картинка в блоке безопасности и аккуратности',
    targetFile: 'care-illustration.webp',
    currentPath: '/assets/care-illustration.webp',
    maxWidth: 1200,
    keepExtension: false
  },
  {
    id: 'home-ill',
    title: 'Иллюстрация «Для квартиры и дома»',
    desc: 'Картинка направления жилых уборок',
    targetFile: 'home-illustration.webp',
    currentPath: '/assets/home-illustration.webp',
    maxWidth: 1200,
    keepExtension: false
  },
  {
    id: 'industry-ill',
    title: 'Иллюстрация «Для бизнеса и производства»',
    desc: 'Картинка промышленного и коммерческого клининга',
    targetFile: 'industry-illustration.webp',
    currentPath: '/assets/industry-illustration.webp',
    maxWidth: 1200,
    keepExtension: false
  },
  {
    id: 'og-home',
    title: 'Превью сайта в мессенджерах (og:image)',
    desc: 'Картинка при отправке ссылки sovakliningspb.ru',
    targetFile: 'home.webp',
    currentPath: '/assets/home.webp',
    maxWidth: 1600,
    keepExtension: false
  },
  {
    id: 'business-img',
    title: 'Дополнительное фото «Бизнес»',
    desc: 'Запасной ассет assets/business.webp',
    targetFile: 'business.webp',
    currentPath: '/assets/business.webp',
    maxWidth: 1600,
    keepExtension: false
  },
  {
    id: 'owl-logo',
    title: 'Логотип сова (owl.png)',
    desc: 'Иконка в шапке и favicon. Сохраняется с прозрачностью',
    targetFile: 'owl.png',
    currentPath: '/assets/owl.png',
    maxWidth: 512,
    keepExtension: true
  },
  {
    id: 'poster-kitchen',
    title: 'Обложка видео «Кухня»',
    desc: 'Постер для первого видео в галерее работ',
    targetFile: 'sova-kitchen-poster.webp',
    currentPath: '/assets/sova-kitchen-poster.jpg',
    worksPosterReplace: '/assets/sova-kitchen-poster.jpg',
    maxWidth: 1280,
    keepExtension: false
  },
  {
    id: 'poster-warehouse',
    title: 'Обложка видео «Склад»',
    desc: 'Постер для промышленного видео в галерее работ',
    targetFile: 'sova-warehouse-new-poster.webp',
    currentPath: '/assets/sova-warehouse-new-poster.jpg',
    worksPosterReplace: '/assets/sova-warehouse-new-poster.jpg',
    maxWidth: 1280,
    keepExtension: false
  }
];

let appMode = localStorage.getItem('sova_admin_mode') || 'server';
let currentLogin = '';
let assetMap = {};
let pendingBlobs = {};
let worksState = { works: [] };
let siteDoc = null;
let siteRawHtml = '';
let activeSubtab = 'hero';
let selectedDialogId = '';

/* ==================== HELPERS ==================== */

let toastTimer = null;
function showToast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

function formatSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

function getQuality() {
  return Number(document.getElementById('webpQuality').value || 82) / 100;
}

function getMaxWidth(slotMax) {
  const uiMax = Number(document.getElementById('webpMaxWidth').value || 1600);
  return Math.min(uiMax, slotMax || uiMax);
}

function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
}

function bytesToHex(buf) {
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

async function derivePbkdf2Hex(password, salt, iterations) {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: Number(iterations), hash: 'SHA-256' },
    keyMat,
    256
  );
  return bytesToHex(bits);
}

async function hmacSha256Hex(keyStr, msgStr) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msgStr));
  return bytesToHex(sig);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ==================== WEBP CONVERTER ==================== */

async function convertImageToWebP(file, maxWidth = 1600, quality = 0.82, keepPng = false) {
  const bitmap = await createImageBitmap(file);
  let width = bitmap.width;
  let height = bitmap.height;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const mime = keepPng ? 'image/png' : 'image/webp';
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      res => (res ? resolve(res) : reject(new Error('Браузер не смог сконвертировать изображение'))),
      mime,
      keepPng ? undefined : quality
    );
  });

  return {
    blob,
    width,
    height,
    originalSize: file.size,
    webpSize: blob.size,
    previewUrl: URL.createObjectURL(blob)
  };
}

/* ==================== STORAGE BACKEND (SERVER / GITHUB) ==================== */

async function githubPutFile(repoRelPath, base64Content, commitMsg) {
  const repo = localStorage.getItem('sova_gh_repo') || 'danilkosnegovik-rgb/sova-site';
  const branch = localStorage.getItem('sova_gh_branch') || 'main';
  const token = localStorage.getItem('sova_gh_token') || '';
  if (!token) throw new Error('Укажите GitHub токен во вкладке «Настройки»');

  const apiUrl = `https://api.github.com/repos/${repo}/contents/${repoRelPath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  let sha = undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const meta = await getRes.json();
    sha = meta.sha;
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ message: commitMsg, content: base64Content, branch, sha })
  });
  if (!putRes.ok) {
    const err = await putRes.json().catch(() => ({}));
    throw new Error(err.message || `Ошибка GitHub API (${putRes.status})`);
  }
  return await putRes.json();
}

async function uploadImageFile(blob, targetFilename, keepExtension = false) {
  if (appMode === 'github') {
    const b64 = await blobToBase64(blob);
    await githubPutFile(`assets/${targetFilename}`, b64, `Update assets/${targetFilename} via SOVA Admin`);
    return `/assets/${targetFilename}`;
  }

  const fd = new FormData();
  fd.append('file', blob, targetFilename);
  fd.append('filename', targetFilename);
  if (keepExtension) fd.append('keepExtension', '1');

  const res = await fetch('/admin/api/upload.php', { method: 'POST', body: fd, credentials: 'same-origin' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка загрузки (${res.status})`);
  return data.path;
}

async function saveWorksToBackend() {
  if (appMode === 'github') {
    const jsonText = JSON.stringify(worksState, null, 2) + '\n';
    const b64 = btoa(unescape(encodeURIComponent(jsonText)));
    await githubPutFile('works.json', b64, 'Update works.json via SOVA Admin');
    return;
  }
  const res = await fetch('/admin/api/save-works.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(worksState)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка сохранения works.json (${res.status})`);
}

async function saveHtmlToBackend(htmlString) {
  if (appMode === 'github') {
    const b64 = btoa(unescape(encodeURIComponent(htmlString)));
    await githubPutFile('index.html', b64, 'Update index.html via SOVA Admin');
    return;
  }
  const res = await fetch('/admin/api/save-content.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ html: htmlString })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка сохранения index.html (${res.status})`);
}

/* ==================== AUTH ==================== */

async function checkSession() {
  if (appMode === 'github') {
    showApp('GitHub API');
    return;
  }
  try {
    const res = await fetch('/admin/api/auth.php?action=session', { credentials: 'same-origin' });
    const data = await res.json();
    if (data.ok && data.authenticated) {
      showApp(data.login || 'admin');
      return;
    }
  } catch (_) {}
  document.getElementById('authScreen').hidden = false;
  document.getElementById('appShell').hidden = true;
}

async function handleLogin(e) {
  e.preventDefault();
  const errBox = document.getElementById('loginError');
  errBox.hidden = true;
  const login = document.getElementById('loginInput').value.trim();
  const password = document.getElementById('passwordInput').value;
  const btn = document.getElementById('loginBtn');
  btn.disabled = true;

  try {
    const chRes = await fetch('/admin/api/auth.php?action=challenge', { credentials: 'same-origin' });
    const ch = await chRes.json();
    if (!chRes.ok || !ch.ok) throw new Error(ch.error || 'Сервер авторизации недоступен');

    const derived = await derivePbkdf2Hex(password, ch.salt, ch.iterations);
    const proof = await hmacSha256Hex(derived, `${ch.nonce}:${login}`);

    const logRes = await fetch('/admin/api/auth.php?action=login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ login, nonce: ch.nonce, proof })
    });
    const resData = await logRes.json();
    if (!logRes.ok || !resData.ok) throw new Error(resData.error || 'Неверный логин или пароль');

    appMode = 'server';
    localStorage.setItem('sova_admin_mode', 'server');
    document.getElementById('passwordInput').value = '';
    showApp(resData.login);
    showToast('Вход выполнен', 'success');
  } catch (err) {
    errBox.textContent = err.message;
    errBox.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

async function handleLogout() {
  if (appMode === 'server') {
    await fetch('/admin/api/auth.php?action=logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  } else {
    appMode = 'server';
    localStorage.setItem('sova_admin_mode', 'server');
  }
  document.getElementById('appShell').hidden = true;
  document.getElementById('authScreen').hidden = false;
}

async function showApp(loginLabel) {
  currentLogin = loginLabel;
  document.getElementById('authScreen').hidden = true;
  document.getElementById('appShell').hidden = false;
  document.getElementById('currentUserBadge').textContent = `👤 ${loginLabel}`;
  updateModeUi();
  await loadAllData();
}

function updateModeUi() {
  document.getElementById('modeBadge').textContent =
    appMode === 'github' ? 'Режим: GitHub API' : 'Режим: Локальный / PHP';
  document.getElementById('storageMode').value = appMode;
  document.getElementById('githubSettingsBox').hidden = appMode !== 'github';
  document.getElementById('ghRepo').value = localStorage.getItem('sova_gh_repo') || 'danilkosnegovik-rgb/sova-site';
  document.getElementById('ghBranch').value = localStorage.getItem('sova_gh_branch') || 'main';
  document.getElementById('ghToken').value = localStorage.getItem('sova_gh_token') || '';
}

/* ==================== LOAD DATA ==================== */

async function loadAllData() {
  await Promise.all([loadAssetsList(), loadWorks(), loadSiteHtml()]);
  renderPhotoSlots();
  renderWorksList();
  renderContentSubtab();
}

async function loadAssetsList() {
  assetMap = {};
  if (appMode !== 'server') return;
  try {
    const res = await fetch('/admin/api/list-assets.php', { credentials: 'same-origin' });
    const data = await res.json();
    if (data.ok && Array.isArray(data.files)) {
      for (const f of data.files) assetMap[f.path] = f;
    }
  } catch (_) {}
}

async function loadWorks() {
  try {
    const res = await fetch('/works.json?t=' + Date.now(), { cache: 'no-store' });
    const data = await res.json();
    worksState = data && Array.isArray(data.works) ? data : { works: [] };
  } catch (_) {
    worksState = { works: [] };
  }
}

async function loadSiteHtml() {
  const res = await fetch('/index.html?t=' + Date.now(), { cache: 'no-store' });
  siteRawHtml = await res.text();
  siteDoc = new DOMParser().parseFromString(siteRawHtml, 'text/html');
  const firstDialog = siteDoc.querySelector('dialog.service-dialog');
  if (firstDialog && !selectedDialogId) selectedDialogId = firstDialog.id;
}

/* ==================== TAB 1: PHOTOS (WEBP) ==================== */

function getActualSlotPath(slot) {
  if (slot.htmlAttrReplace && siteRawHtml.includes(slot.htmlAttrReplace.to)) {
    return slot.htmlAttrReplace.to;
  }
  if (slot.worksPosterReplace) {
    const targetWebp = `/assets/${slot.targetFile}`;
    const hasWebp = worksState.works.some(w => (w.media || []).some(m => m.poster === targetWebp));
    if (hasWebp) return targetWebp;
  }
  return slot.currentPath;
}

function renderPhotoSlots() {
  const grid = document.getElementById('photoSlotsGrid');
  grid.innerHTML = '';

  for (const slot of PHOTO_SLOTS) {
    const actualPath = getActualSlotPath(slot);
    const meta = assetMap[actualPath];
    const isWebp = actualPath.endsWith('.webp');
    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
      <div class="photo-card-top">
        <div>
          <h3>${slot.title}</h3>
          <p class="muted">${slot.desc}</p>
        </div>
        <span class="badge ${isWebp || slot.keepExtension ? '' : 'warn'}">${actualPath.split('.').pop().toUpperCase()}</span>
      </div>
      <div class="preview-box">
        <img id="prev-${slot.id}" src="${actualPath}?t=${Date.now()}" alt="${slot.title}">
      </div>
      <div class="file-meta">
        Файл: <code>${actualPath}</code>${meta ? ` · Размер: <strong>${formatSize(meta.size)}</strong>` : ''}
      </div>
      <div class="file-input-wrap">
        <input type="file" accept="image/*" id="file-${slot.id}">
      </div>
      <div class="convert-stats" id="stats-${slot.id}" hidden></div>
      <div class="btn-row">
        <button type="button" class="btn primary sm" id="save-${slot.id}" disabled>Сохранить на сайт</button>
        <button type="button" class="btn ghost sm" id="dl-${slot.id}" disabled>Скачать файл</button>
      </div>
    `;

    grid.appendChild(card);

    const fileInput = card.querySelector(`#file-${slot.id}`);
    const statsEl = card.querySelector(`#stats-${slot.id}`);
    const prevImg = card.querySelector(`#prev-${slot.id}`);
    const saveBtn = card.querySelector(`#save-${slot.id}`);
    const dlBtn = card.querySelector(`#dl-${slot.id}`);

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        const res = await convertImageToWebP(file, getMaxWidth(slot.maxWidth), getQuality(), slot.keepExtension);
        pendingBlobs[slot.id] = res;
        prevImg.src = res.previewUrl;
        const pct = Math.max(0, Math.round((1 - res.webpSize / res.originalSize) * 100));
        const fmt = slot.keepExtension ? 'PNG' : 'WebP';
        statsEl.textContent = `${fmt} готов (${res.width}×${res.height}): было ${formatSize(res.originalSize)} → стало ${formatSize(res.webpSize)} (экономия ${pct}%)`;
        statsEl.hidden = false;
        saveBtn.disabled = false;
        dlBtn.disabled = false;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    dlBtn.addEventListener('click', () => {
      const p = pendingBlobs[slot.id];
      if (p) downloadBlob(p.blob, slot.targetFile);
    });

    saveBtn.addEventListener('click', async () => {
      const p = pendingBlobs[slot.id];
      if (!p) return;
      saveBtn.disabled = true;
      try {
        const savedPath = await uploadImageFile(p.blob, slot.targetFile, slot.keepExtension);

        // Если слот перешёл с png/jpg на webp — обновим ссылку в index.html или works.json
        if (slot.htmlAttrReplace && siteRawHtml.includes(slot.htmlAttrReplace.from)) {
          const updatedHtml = siteRawHtml.split(slot.htmlAttrReplace.from).join(savedPath);
          await saveHtmlToBackend(updatedHtml);
          await loadSiteHtml();
        }
        if (slot.worksPosterReplace) {
          let changed = false;
          for (const w of worksState.works) {
            for (const m of (w.media || [])) {
              if (m.poster === slot.worksPosterReplace) {
                m.poster = savedPath;
                changed = true;
              }
            }
          }
          if (changed) await saveWorksToBackend();
        }

        delete pendingBlobs[slot.id];
        await loadAssetsList();
        renderPhotoSlots();
        showToast(`Сохранено: ${savedPath}`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
        saveBtn.disabled = false;
      }
    });
  }
}

/* ==================== TAB 2: WORKS GALLERY ==================== */

function renderWorksList() {
  const list = document.getElementById('worksList');
  list.innerHTML = '';

  if (!worksState.works.length) {
    list.innerHTML = '<div class="card"><p class="muted">В галерее пока нет записей. Нажмите «+ Добавить работу».</p></div>';
    return;
  }

  worksState.works.forEach((work, idx) => {
    const item = document.createElement('div');
    item.className = 'work-item';
    const media = (work.media && work.media[0]) || { type: 'image/webp', url: '' };
    const isVideo = (media.type || '').startsWith('video/');

    const previewHtml = isVideo
      ? (media.url
          ? `<video controls preload="metadata" ${media.poster ? `poster="${media.poster}?t=${Date.now()}"` : ''} src="${media.url}"></video>`
          : '<div class="preview-box"><span class="muted">Видео не загружено</span></div>')
      : (media.url ? `<img src="${media.url}?t=${Date.now()}" alt="">` : '<div class="preview-box"><span class="muted">Нет фото</span></div>');

    const videoUploadHtml = isVideo
      ? `<label>
           <span>${media.url ? 'Заменить видео (MP4 / WebM)' : 'Загрузить видео (MP4 / WebM, до 50 МБ)'}</span>
           <input type="file" accept="video/mp4,video/webm,.mp4,.webm" data-work-video-upload="${idx}">
         </label>`
      : '';

    item.innerHTML = `
      <div class="work-media-preview">
        ${previewHtml}
        ${videoUploadHtml}
        <label>
          <span>${isVideo ? 'Заменить обложку (WebP)' : 'Загрузить фото (авто → WebP)'}</span>
          <input type="file" accept="image/*" data-work-upload="${idx}">
        </label>
        <div class="file-meta">${isVideo ? `Видео: ${media.url || 'не загружено'}` : `Фото: ${media.url || 'не загружено'}`}</div>
      </div>
      <div>
        <div class="work-head">
          <span class="badge">${isVideo ? 'ВИДЕО' : 'ФОТО (WebP)'} #${idx + 1}</span>
          <div class="btn-row">
            <button type="button" class="btn ghost sm" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn ghost sm" data-move-down="${idx}" ${idx === worksState.works.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn danger sm" data-delete-work="${idx}">Удалить</button>
          </div>
        </div>
        <label>
          <span>Заголовок работы</span>
          <input type="text" value="${escapeAttr(work.title || '')}" data-work-field="title" data-work-idx="${idx}">
        </label>
        <label>
          <span>Описание (можно оставить пустым)</span>
          <textarea data-work-field="description" data-work-idx="${idx}">${escapeHtml(work.description || '')}</textarea>
        </label>
      </div>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('[data-work-field]').forEach(el => {
    el.addEventListener('input', () => {
      const i = Number(el.dataset.workIdx);
      worksState.works[i][el.dataset.workField] = el.value;
    });
  });

  list.querySelectorAll('[data-move-up]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.moveUp);
      if (i > 0) {
        [worksState.works[i - 1], worksState.works[i]] = [worksState.works[i], worksState.works[i - 1]];
        renderWorksList();
      }
    });
  });

  list.querySelectorAll('[data-move-down]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.moveDown);
      if (i < worksState.works.length - 1) {
        [worksState.works[i + 1], worksState.works[i]] = [worksState.works[i], worksState.works[i + 1]];
        renderWorksList();
      }
    });
  });

  list.querySelectorAll('[data-delete-work]').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.deleteWork);
      if (confirm(`Удалить работу «${worksState.works[i].title || 'без названия'}»?`)) {
        worksState.works.splice(i, 1);
        renderWorksList();
      }
    });
  });

  list.querySelectorAll('[data-work-upload]').forEach(input => {
    input.addEventListener('change', async () => {
      const i = Number(input.dataset.workUpload);
      const file = input.files[0];
      if (!file) return;
      try {
        showToast('Конвертация в WebP и загрузка...', 'info');
        const res = await convertImageToWebP(file, getMaxWidth(1600), getQuality(), false);
        const fname = `work-${Date.now()}.webp`;
        const savedPath = await uploadImageFile(res.blob, fname, false);
        const work = worksState.works[i];
        if (!work.media || !work.media.length) {
          work.media = [{ key: fname, type: 'image/webp', url: savedPath }];
        } else if ((work.media[0].type || '').startsWith('video/')) {
          work.media[0].poster = savedPath;
        } else {
          work.media[0].type = 'image/webp';
          work.media[0].url = savedPath;
          work.media[0].key = fname;
        }
        renderWorksList();
        showToast(`Фото загружено в WebP (${formatSize(res.webpSize)}). Нажмите «Сохранить галерею».`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  list.querySelectorAll('[data-work-video-upload]').forEach(input => {
    input.addEventListener('change', async () => {
      const i = Number(input.dataset.workVideoUpload);
      const file = input.files[0];
      if (!file) return;
      if (file.size > 50 * 1024 * 1024) {
        showToast('Видео превышает 50 МБ. Сожмите файл перед загрузкой.', 'error');
        return;
      }
      try {
        showToast(`Загрузка видео (${formatSize(file.size)})...`, 'info');
        const ext = (file.name.toLowerCase().endsWith('.webm') || file.type === 'video/webm') ? 'webm' : 'mp4';
        const mime = ext === 'webm' ? 'video/webm' : 'video/mp4';
        const fname = `sova-video-${Date.now()}.${ext}`;
        const savedPath = await uploadImageFile(file, fname, true);
        const relPath = savedPath.replace(/^\/+/, '');

        const work = worksState.works[i];
        const existingPoster = (work.media && work.media[0] && work.media[0].poster) || '';
        let posterPath = existingPoster;

        if (!posterPath) {
          try {
            const posterBlob = await captureVideoPosterWebP(file);
            if (posterBlob) {
              const pName = `sova-poster-${Date.now()}.webp`;
              const savedPoster = await uploadImageFile(posterBlob, pName, false);
              posterPath = savedPoster.replace(/^\/+/, '');
            }
          } catch (_) {}
        }

        work.media = [{ key: fname, type: mime, url: relPath, poster: posterPath }];
        renderWorksList();
        showToast(`Видео загружено (${formatSize(file.size)}). Нажмите «Сохранить галерею».`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function captureVideoPosterWebP(videoFile) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(videoFile);
    const vid = document.createElement('video');
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.src = url;
    const cleanup = () => URL.revokeObjectURL(url);
    vid.onerror = () => { cleanup(); resolve(null); };
    vid.onloadeddata = () => {
      try {
        vid.currentTime = Math.min(1.5, Math.max(0.1, (vid.duration || 2) * 0.35));
      } catch (_) {
        cleanup(); resolve(null);
      }
    };
    vid.onseeked = () => {
      try {
        const w = Math.min(1280, vid.videoWidth || 1280);
        const h = Math.round(w * ((vid.videoHeight || 720) / (vid.videoWidth || 1280)));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(vid, 0, 0, w, h);
        c.toBlob(blob => { cleanup(); resolve(blob || null); }, 'image/webp', 0.82);
      } catch (_) {
        cleanup(); resolve(null);
      }
    };
  });
}

function addNewWork() {
  worksState.works.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : `work-${Date.now()}`,
    title: 'Новая работа',
    description: '',
    createdAt: new Date().toISOString(),
    media: [{ key: '', type: 'image/webp', url: '' }]
  });
  renderWorksList();
}

function addNewVideoWork() {
  worksState.works.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : `video-${Date.now()}`,
    title: 'Новое видео',
    description: '',
    createdAt: new Date().toISOString(),
    media: [{ key: '', type: 'video/mp4', url: '', poster: '' }]
  });
  renderWorksList();
}

/* ==================== TAB 3: CONTENT EDITOR (index.html) ==================== */

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, '&quot;');
}

function bindTextEditor(container, labelText, el, isTextarea = false, isHtml = false) {
  if (!el) return;
  const wrap = document.createElement('label');
  const val = isHtml ? el.innerHTML : el.textContent;
  wrap.innerHTML = `<span>${labelText}</span>` + (isTextarea
    ? `<textarea>${escapeHtml(val)}</textarea>`
    : `<input type="text" value="${escapeAttr(val)}">`);
  const input = wrap.querySelector('input, textarea');
  input.addEventListener('input', () => {
    if (isHtml) el.innerHTML = input.value;
    else el.textContent = input.value;
  });
  container.appendChild(wrap);
}

function bindAttrEditor(container, labelText, el, attrName) {
  if (!el) return;
  const wrap = document.createElement('label');
  const val = el.getAttribute(attrName) || '';
  wrap.innerHTML = `<span>${labelText}</span><input type="text" value="${escapeAttr(val)}">`;
  const input = wrap.querySelector('input');
  input.addEventListener('input', () => el.setAttribute(attrName, input.value));
  container.appendChild(wrap);
}

function renderContentSubtab() {
  const area = document.getElementById('contentEditorArea');
  area.innerHTML = '';
  if (!siteDoc) return;

  if (activeSubtab === 'hero') {
    const seoCard = document.createElement('div');
    seoCard.className = 'card';
    seoCard.innerHTML = '<h3>SEO и заголовок вкладки</h3>';
    bindTextEditor(seoCard, 'Заголовок страницы (<title>)', siteDoc.querySelector('title'));
    bindAttrEditor(seoCard, 'Описание (meta description)', siteDoc.querySelector('meta[name="description"]'), 'content');
    area.appendChild(seoCard);

    const heroCard = document.createElement('div');
    heroCard.className = 'card';
    heroCard.innerHTML = '<h3>Первый экран (Hero)</h3>';
    bindTextEditor(heroCard, 'География / подпись сверху (.location)', siteDoc.querySelector('.hero .location'), false, true);
    bindTextEditor(heroCard, 'Надзаголовок (.eyebrow)', siteDoc.querySelector('.hero .eyebrow'));
    bindTextEditor(heroCard, 'Главный заголовок H1 (можно с <span>)', siteDoc.querySelector('.hero h1'), false, true);
    bindTextEditor(heroCard, 'Подзаголовок (.lead)', siteDoc.querySelector('.hero .lead'), true);

    const facts = siteDoc.querySelectorAll('.hero .facts span');
    facts.forEach((f, idx) => bindTextEditor(heroCard, `Факт #${idx + 1}`, f));
    area.appendChild(heroCard);
    return;
  }

  if (activeSubtab === 'prices') {
    const svcSec = siteDoc.getElementById('services');
    if (!svcSec) return;
    const headCard = document.createElement('div');
    headCard.className = 'card';
    headCard.innerHTML = '<h3>Заголовок раздела услуг</h3>';
    bindTextEditor(headCard, 'Заголовок секции', svcSec.querySelector('.section-top h2'));
    bindTextEditor(headCard, 'Вводный текст', svcSec.querySelector('.section-top p'), true);
    area.appendChild(headCard);

    const cards = svcSec.querySelectorAll('article, .service-card, .service, .price-card, .tariff-card');
    cards.forEach((c, idx) => {
      const h = c.querySelector('h3, h4, strong');
      if (!h) return;
      const box = document.createElement('div');
      box.className = 'card';
      box.innerHTML = `<h3>Карточка #${idx + 1}: ${escapeHtml(h.textContent.trim().slice(0, 60))}</h3>`;
      bindTextEditor(box, 'Название', h);
      const priceEl = c.querySelector('.price, .service-price, .tariff-price, [class*="price"]');
      if (priceEl && priceEl !== h) bindTextEditor(box, 'Цена', priceEl);
      c.querySelectorAll('p').forEach((p, pi) => {
        if (p !== priceEl) bindTextEditor(box, `Текст #${pi + 1}`, p, true);
      });
      area.appendChild(box);
    });
    return;
  }

  if (activeSubtab === 'dialogs') {
    const dialogs = Array.from(siteDoc.querySelectorAll('dialog.service-dialog'));
    const selectorCard = document.createElement('div');
    selectorCard.className = 'card';
    selectorCard.innerHTML = '<label><span>Выберите окно услуги для редактирования</span><select id="dialogSelect"></select></label>';
    const sel = selectorCard.querySelector('#dialogSelect');
    dialogs.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id;
      const title = d.querySelector('h2, h3')?.textContent?.trim() || d.id;
      opt.textContent = `${title} (#${d.id})`;
      if (d.id === selectedDialogId) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => {
      selectedDialogId = sel.value;
      renderContentSubtab();
    });
    area.appendChild(selectorCard);

    const dlg = siteDoc.getElementById(selectedDialogId) || dialogs[0];
    if (!dlg) return;

    const editCard = document.createElement('div');
    editCard.className = 'card';
    editCard.innerHTML = `<h3>Редактирование: ${escapeHtml(dlg.querySelector('h2, h3')?.textContent?.trim() || dlg.id)}</h3>`;
    bindTextEditor(editCard, 'Заголовок окна', dlg.querySelector('h2, h3'));
    const leadP = dlg.querySelector('.dialog-lead, .dialog-header p, p');
    if (leadP) bindTextEditor(editCard, 'Описание / цена в шапке', leadP, true);

    dlg.querySelectorAll('section.room-scope, .dialog-section').forEach((sec, si) => {
      const sb = document.createElement('div');
      sb.className = 'scope-box';
      const sh = sec.querySelector('h3, h4');
      if (sh) bindTextEditor(sb, `Подраздел #${si + 1}`, sh);
      const ul = sec.querySelector('ul');
      if (ul) {
        const lines = Array.from(ul.querySelectorAll('li')).map(li => li.textContent.trim()).join('\n');
        const lw = document.createElement('label');
        lw.innerHTML = '<span>Пункты списка (каждый с новой строки)</span><textarea rows="5"></textarea>';
        const ta = lw.querySelector('textarea');
        ta.value = lines;
        ta.addEventListener('input', () => {
          ul.innerHTML = '';
          ta.value.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
            const li = siteDoc.createElement('li');
            li.textContent = line;
            ul.appendChild(li);
          });
        });
        sb.appendChild(lw);
      }
      editCard.appendChild(sb);
    });

    // Если в диалоге списки без .room-scope
    if (!dlg.querySelector('section.room-scope')) {
      dlg.querySelectorAll('ul').forEach((ul, ui) => {
        const lines = Array.from(ul.querySelectorAll('li')).map(li => li.textContent.trim()).join('\n');
        const lw = document.createElement('label');
        lw.innerHTML = `<span>Список #${ui + 1} (каждый пункт с новой строки)</span><textarea rows="5"></textarea>`;
        const ta = lw.querySelector('textarea');
        ta.value = lines;
        ta.addEventListener('input', () => {
          ul.innerHTML = '';
          ta.value.split('\n').map(s => s.trim()).filter(Boolean).forEach(line => {
            const li = siteDoc.createElement('li');
            li.textContent = line;
            ul.appendChild(li);
          });
        });
        editCard.appendChild(lw);
      });
    }

    dlg.querySelectorAll('.scope-note, .dialog-note, .dialog-exclusion').forEach((note, ni) => {
      bindTextEditor(editCard, `Примечание / исключение #${ni + 1}`, note, true, true);
    });
    area.appendChild(editCard);
    return;
  }

  if (activeSubtab === 'sections') {
    const ids = [
      { sel: '.care-section', name: 'Бережный подход' },
      { sel: '#how', name: 'Как мы работаем' },
      { sel: '#contract', name: 'Договор и акты' },
      { sel: '#guarantees', name: 'Гарантии' },
      { sel: '#faq', name: 'Частые вопросы (FAQ)' }
    ];
    for (const item of ids) {
      const sec = siteDoc.querySelector(item.sel);
      if (!sec) continue;
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `<h3>${item.name}</h3>`;
      bindTextEditor(card, 'Заголовок раздела', sec.querySelector('h2'));

      const details = sec.querySelectorAll('details');
      if (details.length) {
        details.forEach((d, di) => {
          const box = document.createElement('div');
          box.className = 'scope-box';
          bindTextEditor(box, `Вопрос #${di + 1}`, d.querySelector('summary'));
          const ans = d.querySelector('p, .faq-answer, div');
          if (ans) bindTextEditor(box, `Ответ #${di + 1}`, ans, true);
          card.appendChild(box);
        });
      } else {
        sec.querySelectorAll('h3').forEach((h, hi) => bindTextEditor(card, `Подзаголовок #${hi + 1}`, h));
        sec.querySelectorAll('p').forEach((p, pi) => bindTextEditor(card, `Абзац #${pi + 1}`, p, true));
      }
      area.appendChild(card);
    }
    return;
  }

  if (activeSubtab === 'contacts') {
    const cSec = siteDoc.getElementById('contacts');
    if (cSec) {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = '<h3>Контакты (Ольга и Виталий)</h3>';
      bindTextEditor(card, 'Заголовок секции контактов', cSec.querySelector('h2'));
      cSec.querySelectorAll('.person').forEach((person, pi) => {
        const box = document.createElement('div');
        box.className = 'scope-box';
        bindTextEditor(box, `Контакт #${pi + 1} — имя/направление`, person.querySelector('h3'));
        const phone = person.querySelector('a.phone');
        if (phone) {
          bindTextEditor(box, 'Телефон (текст)', phone);
          bindAttrEditor(box, 'Телефон (ссылка tel:)', phone, 'href');
        }
        person.querySelectorAll('.messengers a').forEach((a, ai) => {
          bindTextEditor(box, `Мессенджер #${ai + 1} (текст)`, a);
          bindAttrEditor(box, `Мессенджер #${ai + 1} (ссылка)`, a, 'href');
        });
        const maxEl = person.querySelector('.max');
        if (maxEl) bindTextEditor(box, 'Подпись MAX / доп. строка', maxEl);
        card.appendChild(box);
      });

      const emailA = cSec.querySelector('.email a');
      if (emailA) {
        bindTextEditor(card, 'Почта (текст)', emailA);
        bindAttrEditor(card, 'Почта (mailto:)', emailA, 'href');
      }
      const emailP = cSec.querySelector('.email p');
      if (emailP) bindTextEditor(card, 'Подпись под почтой', emailP, true);
      area.appendChild(card);
    }

    const footer = siteDoc.querySelector('footer');
    if (footer) {
      const fCard = document.createElement('div');
      fCard.className = 'card';
      fCard.innerHTML = '<h3>Подвал сайта (Footer)</h3>';
      footer.querySelectorAll('span, p').forEach((el, i) => bindTextEditor(fCard, `Строка #${i + 1}`, el));
      area.appendChild(fCard);
    }
  }
}

function serializeSiteHtml() {
  return '<!doctype html>\n' + siteDoc.documentElement.outerHTML;
}

/* ==================== SETTINGS & PASSWORD CHANGE ==================== */

async function handleChangeCredentials(e) {
  e.preventDefault();
  if (appMode !== 'server') {
    showToast('Смена пароля .env доступна только в режиме «Локальный / PHP-сервер»', 'error');
    return;
  }
  const curPassword = document.getElementById('curPassword').value;
  const newLogin = document.getElementById('newLogin').value.trim();
  const newPassword = document.getElementById('newPassword').value;
  const newPassword2 = document.getElementById('newPassword2').value;
  if (newPassword !== newPassword2) {
    showToast('Новые пароли не совпадают', 'error');
    return;
  }

  try {
    const chRes = await fetch('/admin/api/auth.php?action=challenge', { credentials: 'same-origin' });
    const ch = await chRes.json();
    if (!chRes.ok || !ch.ok) throw new Error(ch.error || 'Ошибка challenge');

    const curDerived = await derivePbkdf2Hex(curPassword, ch.salt, ch.iterations);
    const currentProof = await hmacSha256Hex(curDerived, `${ch.nonce}:${currentLogin}`);

    const newSalt = randomHex(16);
    const iterations = 120000;
    const newHash = await derivePbkdf2Hex(newPassword, newSalt, iterations);

    const res = await fetch('/admin/api/auth.php?action=change-credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ nonce: ch.nonce, currentProof, newLogin, newSalt, newHash, iterations })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось обновить пароль');

    currentLogin = data.login;
    document.getElementById('currentUserBadge').textContent = `👤 ${currentLogin}`;
    e.target.reset();
    showToast('Логин и пароль успешно обновлены в .env!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ==================== INIT ==================== */

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('logoutBtn').addEventListener('click', handleLogout);
  document.getElementById('openGithubModeBtn').addEventListener('click', () => {
    appMode = 'github';
    localStorage.setItem('sova_admin_mode', 'github');
    showApp('GitHub API');
    document.querySelector('.tab[data-tab="settings"]').click();
  });

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  document.querySelectorAll('.subtab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.subtab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeSubtab = btn.dataset.subtab;
      renderContentSubtab();
    });
  });

  const qInput = document.getElementById('webpQuality');
  qInput.addEventListener('input', () => {
    document.getElementById('webpQualityVal').textContent = `${qInput.value}%`;
  });

  document.getElementById('addWorkBtn').addEventListener('click', addNewWork);
  document.getElementById('addVideoBtn').addEventListener('click', addNewVideoWork);
  document.getElementById('saveWorksBtn').addEventListener('click', async () => {
    try {
      await saveWorksToBackend();
      showToast('Галерея works.json сохранена!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('reloadContentBtn').addEventListener('click', async () => {
    await loadSiteHtml();
    renderContentSubtab();
    showToast('Содержимое index.html перечитано с диска', 'info');
  });

  document.getElementById('saveContentBtn').addEventListener('click', async () => {
    try {
      const html = serializeSiteHtml();
      await saveHtmlToBackend(html);
      siteRawHtml = html;
      showToast('Изменения сохранены в index.html (бэкап создан в .backups/)', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('storageMode').addEventListener('change', (e) => {
    document.getElementById('githubSettingsBox').hidden = e.target.value !== 'github';
  });

  document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    appMode = document.getElementById('storageMode').value;
    localStorage.setItem('sova_admin_mode', appMode);
    localStorage.setItem('sova_gh_repo', document.getElementById('ghRepo').value.trim());
    localStorage.setItem('sova_gh_branch', document.getElementById('ghBranch').value.trim() || 'main');
    localStorage.setItem('sova_gh_token', document.getElementById('ghToken').value.trim());
    updateModeUi();
    showToast('Настройки сохранены', 'success');
  });

  document.getElementById('changeCredsForm').addEventListener('submit', handleChangeCredentials);

  checkSession();
});
