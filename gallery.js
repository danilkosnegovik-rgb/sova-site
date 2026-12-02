(() => {
  const grid = document.getElementById('works-grid');
  if (!grid) return;

  function buildWorkCard(work) {
    const card = document.createElement('article');
    card.className = 'work-card';
    const media = document.createElement('div');
    media.className = 'work-media';
    for (const item of (work.media || [])) {
      const isVideo = (item.type || '').startsWith('video/');
      const el = document.createElement(isVideo ? 'video' : 'img');
      el.src = item.url || '/media/' + item.key;
      if (isVideo) {
        el.controls = true;
        el.preload = 'metadata';
        el.playsInline = true;
        if (item.poster) el.poster = item.poster;
      } else {
        el.alt = work.title || 'Выполненная работа С·О·В·А';
        el.loading = 'lazy';
      }
      media.append(el);
    }
    const copy = document.createElement('div');
    copy.className = 'work-copy';
    const title = document.createElement('h3');
    title.textContent = work.title || '';
    copy.append(title);
    if (work.description) {
      const p = document.createElement('p');
      p.textContent = work.description;
      copy.append(p);
    }
    card.append(media, copy);
    return card;
  }

  function ensureGalleryDialog(works) {
    let dlg = document.getElementById('works-gallery-dialog');
    if (dlg) dlg.remove();

    dlg = document.createElement('dialog');
    dlg.id = 'works-gallery-dialog';
    dlg.className = 'service-dialog works-gallery-dialog';
    dlg.setAttribute('aria-label', 'Все фото и видео выполненных работ');

    const shell = document.createElement('div');
    shell.className = 'sova-modal-shell';

    const head = document.createElement('div');
    head.className = 'sova-modal-head';
    head.innerHTML = `
      <div class="sova-modal-head-left">
        <h2>Наши работы</h2>
        <span class="sova-modal-price-pill">Всего: ${works.length}</span>
      </div>
      <button type="button" class="sova-modal-close" aria-label="Закрыть галерею">×</button>
    `;

    const body = document.createElement('div');
    body.className = 'sova-modal-body';
    const allGrid = document.createElement('div');
    allGrid.className = 'works-modal-grid';
    for (const w of works) allGrid.append(buildWorkCard(w));
    body.append(allGrid);

    shell.append(head, body);
    dlg.append(shell);
    document.body.append(dlg);

    function closeGallery() {
      dlg.querySelectorAll('video').forEach((v) => v.pause());
      dlg.close();
      document.body.classList.remove('dialog-open');
    }

    head.querySelector('.sova-modal-close').addEventListener('click', closeGallery);
    dlg.addEventListener('close', () => {
      dlg.querySelectorAll('video').forEach((v) => v.pause());
      document.body.classList.remove('dialog-open');
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          closeGallery();
        }
      }
    });

    return dlg;
  }

  fetch('/works.json?t=' + Date.now(), { cache: 'no-store' })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .then(({ works }) => {
      grid.replaceChildren();
      if (!works || !works.length) {
        const p = document.createElement('p');
        p.className = 'gallery-empty';
        p.textContent = 'Здесь появятся фотографии и видео выполненных работ.';
        grid.append(p);
        return;
      }

      // На главной странице показываем одно главное видео
      grid.classList.add('works-featured-mode');
      const featured = buildWorkCard(works[0]);
      featured.classList.add('work-card-featured');

      const ctaCard = document.createElement('div');
      ctaCard.className = 'works-more-card';
      ctaCard.innerHTML = `
        <p class="eyebrow">Галерея объектов</p>
        <h3>Все фото и видео выполненных работ</h3>
        <p class="works-more-desc">Смотрите реальные ролики и фотографии с квартир, складов и производственных объектов — всего материалов: <strong>${works.length}</strong>.</p>
        <button type="button" class="btn orange works-open-all-btn">Открыть всю галерею (${works.length})</button>
      `;

      const galleryDlg = ensureGalleryDialog(works);
      ctaCard.querySelector('.works-open-all-btn').addEventListener('click', () => {
        grid.querySelectorAll('video').forEach((v) => v.pause());
        galleryDlg.showModal();
        document.body.classList.add('dialog-open');
      });

      grid.append(featured, ctaCard);
    })
    .catch(() => {
      grid.textContent = 'Не удалось загрузить работы. Обновите страницу или свяжитесь с нами.';
    });
})();
