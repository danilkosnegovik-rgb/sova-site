'use strict';

/* ==========================================================================
   С·О·В·А — Motion, Animated Original Logo, Tabbed Modals & Client Calculator
   - Не изменяет оригинальный логотип и бренд С·О·В·А.
   - Сохраняет все оригинальные тексты и все доп. услуги до последнего слова.
   - Не собирает персональные данные (только расчёт в браузере + выбор канала).
   ========================================================================== */

(() => {
  const MIN_ORDER = 10000;

  // Все переходящие кнопки контакта — на Виталия
  // Когда появится прямая ссылка на группу/страницу ВК (вида https://vk.ru/sova_spb), впишите её в vk — кнопка включится автоматически
  const VITALIY_CHANNEL = {
    telegram: 'https://t.me/VitaliyDanilko',
    whatsapp: 'https://wa.me/79522842927',
    vk: 'https://vk.me/vertol777',
    maxPhone: '+7 952 284-29-27',
    email: 'kliningsova@mail.ru'
  };
  const CHANNELS = {
    home: VITALIY_CHANNEL,
    business: VITALIY_CHANNEL
  };

  // Конфигурация услуг (базовые ставки строго по утверждённому прайсу С·О·В·А)
  const SERVICE_META = {
    'detail-regular':    { name: 'Поддерживающая уборка',  rate: 95,  group: 'home',     defaultArea: 60,  maxArea: 300 },
    'detail-general':    { name: 'Генеральная уборка',     rate: 400, group: 'home',     defaultArea: 55,  maxArea: 300 },
    'detail-repair':     { name: 'Уборка после ремонта',   rate: 350, group: 'home',     defaultArea: 65,  maxArea: 350 },
    'detail-homes':      { name: 'Уборка квартир и домов', rate: 300, group: 'home',     defaultArea: 60,  maxArea: 350 },
    'detail-warehouse':  {
      name: 'Промышленный клининг',
      rate: 300,
      modes: [
        { label: 'Склад / производство / завод — от 300 ₽/м²', rate: 300 },
        { label: 'Офис / бизнес-центр / магазин и ТЦ — от 300 ₽/м²', rate: 300 },
        { label: 'Ресторан / мед. помещение / подъезд — от 300 ₽/м²', rate: 300 }
      ],
      group: 'business',
      defaultArea: 150,
      maxArea: 5000
    },
    'detail-sauna':      {
      name: 'Бани и сауны',
      rate: 60,
      modes: [
        { label: 'Поддерживающая — от 60 ₽/м²', rate: 60 },
        { label: 'Генеральная — от 140 ₽/м²', rate: 140 }
      ],
      group: 'business',
      defaultArea: 120,
      maxArea: 1000
    },
    'detail-facade':     { name: 'Очистка фасадов',        rate: 40,  group: 'business', defaultArea: 350, maxArea: 5000 },
    'detail-autoservice':{ name: 'Автосервисы',            rate: 80,  group: 'business', defaultArea: 250, maxArea: 3000 },
    'detail-concrete':   { name: 'Роторная очистка пола',  rate: 110, group: 'business', defaultArea: 300, maxArea: 5000 }
  };

  const formatRub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;

  /* ==================== 1. ЖИВОЙ ОРИГИНАЛЬНЫЙ ЛОГОТИП + ПАРАЛЛАКС ==================== */
  function initLogoAndMotion() {
    const header = document.querySelector('header');
    const brand = document.querySelector('.brand');
    const brandImg = brand ? brand.querySelector('img') : null;

    let progressBar = null;
    const circumference = 2 * Math.PI * 26;

    if (brand && brandImg && !brand.querySelector('.brand-owl-ring')) {
      const ring = document.createElement('span');
      ring.className = 'brand-owl-ring';
      ring.innerHTML = `
        <svg class="owl-progress-svg" viewBox="0 0 58 58" aria-hidden="true">
          <defs>
            <linearGradient id="sovaRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#075564"/>
              <stop offset="100%" stop-color="#ee741f"/>
            </linearGradient>
          </defs>
          <circle class="owl-progress-track" cx="29" cy="29" r="26"></circle>
          <circle class="owl-progress-bar" cx="29" cy="29" r="26"
            stroke-dasharray="${circumference.toFixed(1)}"
            stroke-dashoffset="${circumference.toFixed(1)}"></circle>
        </svg>
      `;
      brandImg.parentNode.insertBefore(ring, brandImg);
      ring.appendChild(brandImg);
      progressBar = ring.querySelector('.owl-progress-bar');
    }

    // Стеклянные бейджи поверх оригинальной hero.webp (без изменения самого изображения)
    const heroArt = document.querySelector('.hero-art');
    const heroImg = heroArt ? heroArt.querySelector('img') : null;
    if (heroArt && !heroArt.querySelector('.hero-float-badges')) {
      const badges = document.createElement('div');
      badges.className = 'hero-float-badges';
      badges.innerHTML = `
        <div class="hero-glass-pill">Квартиры и дома<strong>от 95 ₽/м²</strong></div>
        <div class="hero-glass-pill">Коммерческий клининг<strong>от 40 ₽/м²</strong></div>
      `;
      heroArt.appendChild(badges);
    }

    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, y / maxScroll));

        if (header) header.classList.toggle('is-scrolled', y > 24);
        if (progressBar) {
          progressBar.style.strokeDashoffset = (circumference * (1 - ratio)).toFixed(1);
        }
        if (heroImg) {
          if (window.innerWidth > 780 && y < 900) {
            const zoom = 1 + Math.min(0.18, (y / 700) * 0.18);
            heroImg.style.transform = `scale(${zoom.toFixed(3)})`;
          } else if (window.innerWidth <= 780) {
            heroImg.style.transform = '';
          }
        }
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Мягкий 3D-отклик оригинальной совы на движение мыши (только на ПК)
    if (heroArt && heroImg && window.matchMedia('(pointer: fine)').matches) {
      heroArt.addEventListener('mousemove', (e) => {
        const r = heroArt.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        const dy = (e.clientY - r.top) / r.height - 0.5;
        heroImg.style.transform = `scale(1.04) translate(${(-dx * 10).toFixed(1)}px, ${(-dy * 10).toFixed(1)}px)`;
      });
      heroArt.addEventListener('mouseleave', () => {
        heroImg.style.transform = 'scale(1.02) translate(0, 0)';
      });
    }

    // Плавное появление карточек при прокрутке
    const revealTargets = document.querySelectorAll('.service, .service-card, .care-card, .guarantee-card, .work-card, .person, .faq details');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.08 });
      revealTargets.forEach((el) => {
        el.classList.add('sova-reveal');
        io.observe(el);
      });
    }
  }

  /* ==================== 2. ПАРСИНГ ОРИГИНАЛЬНЫХ ДОП. УСЛУГ ==================== */
  function parseExtraItemsFromList(ul) {
    if (!ul) return [];
    const items = [];
    ul.querySelectorAll('li').forEach((li, idx) => {
      const rawText = li.textContent.replace(/\s+/g, ' ').trim();
      if (!rawText) return;
      const b = li.querySelector('b, strong');
      const priceText = b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
      let name = rawText;
      if (priceText && rawText.endsWith(priceText)) {
        name = rawText.slice(0, rawText.length - priceText.length).trim();
      }
      // Извлекаем число цены (например, "от 1 000 ₽ / шт." -> 1000)
      const numMatch = (priceText || rawText).match(/(\d[\d\s]*)\s*₽/);
      const unitPrice = numMatch ? parseInt(numMatch[1].replace(/\s+/g, ''), 10) : 0;
      items.push({
        id: `ex-${idx}`,
        name: name || rawText,
        priceLabel: priceText || (unitPrice ? `от ${formatRub(unitPrice)}` : 'по согласованию'),
        unitPrice,
        qty: 0
      });
    });
    return items;
  }

  /* ==================== 3. ПОСТРОЕНИЕ КАЛЬКУЛЯТОРА (БЕЗ СБОРА ПДН) ==================== */
  function createCalculatorUI(serviceId, extrasList) {
    const meta = SERVICE_META[serviceId] || { name: 'Уборка', rate: 100, group: 'home', defaultArea: 60, maxArea: 500 };
    const ch = CHANNELS[meta.group] || CHANNELS.home;
    const extras = extrasList.map((x) => ({ ...x, qty: 0 }));

    let area = meta.defaultArea;
    const modes = Array.isArray(meta.modes) && meta.modes.length ? meta.modes : null;
    let activeRate = modes ? modes[0].rate : meta.rate;
    let activeSubLabel = modes ? modes[0].label : '';

    const grid = document.createElement('div');
    grid.className = 'sova-calc-grid';

    // Левая колонка — все оригинальные доп. услуги (или пояснение для коммерции)
    const left = document.createElement('div');
    left.className = 'sova-extras-wrap';

    if (extras.length) {
      const head = document.createElement('div');
      head.className = 'sova-send-title';
      head.textContent = `Дополнительные работы (${extras.length} позиций) — выберите нужное:`;
      left.appendChild(head);

      const scroll = document.createElement('div');
      scroll.className = 'sova-extras-scroll';

      extras.forEach((ex) => {
        const card = document.createElement('div');
        card.className = 'sova-extra-card';

        const info = document.createElement('div');
        info.className = 'sova-extra-info';
        info.innerHTML = `<div class="sova-extra-name"></div><div class="sova-extra-price"></div>`;
        info.querySelector('.sova-extra-name').textContent = ex.name;
        info.querySelector('.sova-extra-price').textContent = ex.priceLabel;
        card.appendChild(info);

        if (ex.unitPrice > 0) {
          const st = document.createElement('div');
          st.className = 'sova-stepper';
          const minus = document.createElement('button');
          minus.type = 'button';
          minus.textContent = '−';
          minus.setAttribute('aria-label', 'Уменьшить');
          const val = document.createElement('span');
          val.textContent = '0';
          const plus = document.createElement('button');
          plus.type = 'button';
          plus.textContent = '+';
          plus.setAttribute('aria-label', 'Добавить');

          const sync = () => {
            val.textContent = String(ex.qty);
            card.classList.toggle('is-selected', ex.qty > 0);
            recalc();
          };
          minus.addEventListener('click', () => { if (ex.qty > 0) { ex.qty--; sync(); } });
          plus.addEventListener('click', () => { ex.qty++; sync(); });
          st.append(minus, val, plus);
          card.appendChild(st);
        } else {
          const badge = document.createElement('span');
          badge.className = 'sova-badge-eval';
          badge.textContent = 'по согласованию';
          card.appendChild(badge);
        }

        scroll.appendChild(card);
      });

      left.appendChild(scroll);
    } else {
      left.innerHTML = `
        <div class="sova-zone-card active">
          <p style="margin:0 0 10px;font-weight:700;">Дополнительные работы для коммерческих объектов</p>
          <p style="margin:0;font-size:14px;color:var(--muted);">
            Высотные работы, сложные загрязнения, спецхимия и нестандартные зоны рассчитываются индивидуально после осмотра объекта.
            Укажите ориентировочную площадь справа, чтобы получить базовый расчёт и отправить его удобным способом.
          </p>
        </div>
      `;
    }

    // Правая колонка — калькулятор + 5 каналов отправки (без имени Ольга и без форм ПДн)
    const right = document.createElement('div');
    right.className = 'sova-calc-box';
    right.innerHTML = `
      <h4>Расчёт ориентировочной стоимости</h4>
      ${modes ? `
        <div class="sova-submode-row">
          ${modes.map((m, idx) => `<button type="button" class="sova-submode-btn ${idx === 0 ? 'active' : ''}" data-mode-idx="${idx}">${m.label}</button>`).join('')}
        </div>
      ` : ''}
      <div class="sova-area-row">
        <span>Площадь объекта (м²):</span>
        <input type="number" class="sova-area-input" min="10" max="${meta.maxArea}" value="${area}">
      </div>
      <input type="range" class="sova-range" min="10" max="${meta.maxArea}" step="${meta.maxArea > 500 ? 10 : 5}" value="${area}">
      <div class="sova-breakdown">
        <div class="sova-breakdown-row"><span class="bd-base-label"></span><strong class="bd-base-val"></strong></div>
        <div class="sova-breakdown-row"><span class="bd-ex-label">Дополнительные работы:</span><strong class="bd-ex-val">0 ₽</strong></div>
      </div>
      <div class="sova-total-line">
        <div class="sova-total-label">Ориентировочно</div>
        <div class="calc-total-num">от 10 000 ₽</div>
      </div>
      <div class="sova-min-hint">
        Минимальная стоимость заказа — 10 000 ₽. Окончательная цена фиксируется после оценки объекта и согласования работ.
      </div>
      <div class="sova-send-title">Отправить расчёт удобным способом:</div>
      <div class="sova-channels">
        <a class="sova-ch-btn" data-ch="tg" target="_blank" rel="noopener">Telegram</a>
        <a class="sova-ch-btn" data-ch="wa" target="_blank" rel="noopener">WhatsApp</a>
        ${ch.vk ? `<a class="sova-ch-btn" data-ch="vk" target="_blank" rel="noopener">ВК</a>` : ''}
        <button type="button" class="sova-ch-btn" data-ch="max">MAX</button>
        <a class="sova-ch-btn" data-ch="mail">Почта</a>
        <button type="button" class="sova-ch-btn copy-btn" data-ch="copy">Скопировать расчёт</button>
      </div>
      <div class="sova-ch-notice" hidden></div>
    `;

    const areaInput = right.querySelector('.sova-area-input');
    const areaRange = right.querySelector('.sova-range');
    const bdBaseLabel = right.querySelector('.bd-base-label');
    const bdBaseVal = right.querySelector('.bd-base-val');
    const bdExVal = right.querySelector('.bd-ex-val');
    const totalEl = right.querySelector('.calc-total-num');
    const noticeEl = right.querySelector('.sova-ch-notice');

    const tgLink = right.querySelector('[data-ch="tg"]');
    const waLink = right.querySelector('[data-ch="wa"]');
    const vkLink = right.querySelector('[data-ch="vk"]');
    const maxBtn = right.querySelector('[data-ch="max"]');
    const mailLink = right.querySelector('[data-ch="mail"]');
    const copyBtn = right.querySelector('[data-ch="copy"]');

    let currentSummaryText = '';

    function showNotice(text) {
      noticeEl.textContent = text;
      noticeEl.hidden = false;
      clearTimeout(noticeEl._t);
      noticeEl._t = setTimeout(() => { noticeEl.hidden = true; }, 6500);
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(() => {});
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return Promise.resolve();
    }

    function recalc() {
      const baseSum = area * activeRate;
      const chosen = extras.filter((x) => x.qty > 0);
      const extrasSum = chosen.reduce((s, x) => s + x.qty * x.unitPrice, 0);
      const rawTotal = baseSum + extrasSum;
      const finalTotal = Math.max(MIN_ORDER, rawTotal);

      bdBaseLabel.textContent = `База (${area} м² × ${activeRate} ₽):`;
      bdBaseVal.textContent = formatRub(baseSum);
      bdExVal.textContent = extrasSum > 0 ? `+ ${formatRub(extrasSum)}` : '0 ₽';
      totalEl.textContent = `от ${formatRub(finalTotal)}`;

      const svcTitle = activeSubLabel ? `${meta.name} — ${activeSubLabel}` : meta.name;
      const lines = [
        `Здравствуйте! Расчёт на сайте С·О·В·А:`,
        `Услуга: ${svcTitle}`,
        `Площадь: ${area} м²`
      ];
      if (chosen.length) {
        lines.push('Доп. работы:');
        chosen.forEach((x) => lines.push(`• ${x.name} × ${x.qty} (${x.priceLabel})`));
      }
      lines.push(`Ориентировочно: от ${formatRub(finalTotal)}`);
      currentSummaryText = lines.join('\n');

      const enc = encodeURIComponent(currentSummaryText);
      tgLink.href = `${ch.telegram}?text=${enc}`;
      waLink.href = `${ch.whatsapp}?text=${enc}`;
      if (vkLink) vkLink.href = ch.vk;
      mailLink.href = `mailto:${ch.email}?subject=${encodeURIComponent('Расчёт уборки С·О·В·А')}&body=${enc}`;
    }

    areaInput.addEventListener('input', () => {
      area = Math.max(10, Math.min(meta.maxArea, parseInt(areaInput.value, 10) || 10));
      areaRange.value = String(area);
      recalc();
    });
    areaRange.addEventListener('input', () => {
      area = parseInt(areaRange.value, 10) || 10;
      areaInput.value = String(area);
      recalc();
    });

    right.querySelectorAll('.sova-submode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.modeIdx || 0);
        right.querySelectorAll('.sova-submode-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (modes && modes[idx]) {
          activeRate = modes[idx].rate;
          activeSubLabel = modes[idx].label;
        }
        recalc();
      });
    });

    if (vkLink) {
      vkLink.addEventListener('click', () => {
        copyText(currentSummaryText);
        showNotice('Текст расчёта скопирован — просто вставьте его в сообщение ВКонтакте.');
      });
    }

    maxBtn.addEventListener('click', () => {
      copyText(currentSummaryText);
      showNotice(`Расчёт скопирован! Откройте MAX и отправьте его на номер ${ch.maxPhone}.`);
    });

    copyBtn.addEventListener('click', () => {
      copyText(currentSummaryText);
      showNotice('Расчёт скопирован в буфер обмена!');
    });

    // Мобильный переключатель внутри калькулятора (чтобы не было скомкано на телефоне)
    const mobSwitch = document.createElement('div');
    mobSwitch.className = 'sova-calc-mob-switch';
    mobSwitch.innerHTML = `
      <button type="button" class="sova-cmob-btn active" data-pane="calc">Расчёт цены</button>
      <button type="button" class="sova-cmob-btn" data-pane="extras">Доп. услуги${extras.length ? ` (${extras.length})` : ''}</button>
    `;
    grid.classList.add('mob-show-calc');
    mobSwitch.querySelectorAll('.sova-cmob-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        mobSwitch.querySelectorAll('.sova-cmob-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const showExtras = btn.dataset.pane === 'extras';
        grid.classList.toggle('mob-show-extras', showExtras);
        grid.classList.toggle('mob-show-calc', !showExtras);
      });
    });

    recalc();
    if (extras.length) grid.append(mobSwitch);
    grid.append(left, right);
    return grid;
  }

  /* ==================== 4. ТРАНСФОРМАЦИЯ 9 МОДАЛОК В ВКЛАДКИ ==================== */
  const EXTRA_CACHE = {};

  function enhanceServiceDialogs() {
    const dialogs = document.querySelectorAll('dialog.service-dialog');
    dialogs.forEach((dlg) => {
      if (dlg.dataset.sovaEnhanced) return;
      dlg.dataset.sovaEnhanced = '1';

      const id = dlg.id;
      const meta = SERVICE_META[id];
      const titleEl = dlg.querySelector('h2');
      const titleText = titleEl ? titleEl.textContent.trim() : (meta ? meta.name : 'Услуга');

      // Ищем цену в шапке диалога
      const priceEl = dlg.querySelector('.dialog-price, .service-price, .price');
      const priceText = priceEl ? priceEl.textContent.trim() : (meta ? `от ${meta.rate} ₽ / м²` : '');

      // Извлекаем все доп. услуги из оригинального ul.price-list (до последнего слова!)
      const priceListUl = dlg.querySelector('ul.price-list');
      const parsedExtras = parseExtraItemsFromList(priceListUl);
      EXTRA_CACHE[id] = parsedExtras;

      // Собираем оригинальные секции
      const roomScopes = Array.from(dlg.querySelectorAll('section.room-scope'));

      // Ищем блок «Важно: что не входит»
      const allH3 = Array.from(dlg.querySelectorAll('h3'));
      const exclH3 = allH3.find((h) => /не входит/i.test(h.textContent));
      const exclUl = exclH3 ? exclH3.nextElementSibling : null;

      // Примечания внизу (минимальный заказ, СБП, и др.)
      const notes = Array.from(dlg.querySelectorAll('.scope-note')).map((n) => n.cloneNode(true));

      // Сохраняем оригинальный контент в скрытом буфере (или переносим узлы в вкладки)
      const shell = document.createElement('div');
      shell.className = 'sova-modal-shell';

      // Шапка модалки
      const head = document.createElement('div');
      head.className = 'sova-modal-head';
      head.innerHTML = `
        <div class="sova-modal-head-left">
          <h2></h2>
          ${priceText ? `<span class="sova-modal-price-pill"></span>` : ''}
        </div>
        <button type="button" class="sova-modal-close dialog-close" aria-label="Закрыть">×</button>
      `;
      head.querySelector('h2').textContent = titleText;
      if (priceText) head.querySelector('.sova-modal-price-pill').textContent = priceText;
      head.querySelector('.sova-modal-close').addEventListener('click', () => {
        dlg.close();
        document.body.classList.remove('dialog-open');
      });

      const tabsBar = document.createElement('div');
      tabsBar.className = 'sova-modal-tabs';
      const bodyWrap = document.createElement('div');
      bodyWrap.className = 'sova-modal-body';

      const panels = [];
      function addTab(label, contentNode, extraClass = '') {
        const idx = panels.length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sova-mtab ${extraClass} ${idx === 0 ? 'active' : ''}`.trim();
        btn.textContent = label;
        const panel = document.createElement('div');
        panel.className = `sova-modal-panel ${idx === 0 ? 'active' : ''}`.trim();
        panel.appendChild(contentNode);

        btn.addEventListener('click', () => {
          tabsBar.querySelectorAll('.sova-mtab').forEach((b) => b.classList.remove('active'));
          bodyWrap.querySelectorAll('.sova-modal-panel').forEach((p) => p.classList.remove('active'));
          btn.classList.add('active');
          panel.classList.add('active');
        });

        tabsBar.appendChild(btn);
        bodyWrap.appendChild(panel);
        panels.push(panel);
      }

      if (roomScopes.length >= 2 && meta && meta.group === 'home') {
        // Жилая услуга: Вкладка 1 — «Что входит» с подвкладками по зонам (Комнаты / Кухня / Ванная / Прихожая)
        const incWrap = document.createElement('div');
        const pills = document.createElement('div');
        pills.className = 'sova-zone-pills';
        const cardsHolder = document.createElement('div');

        roomScopes.forEach((rs, rIdx) => {
          const zTitleEl = rs.querySelector('h4, h3, strong');
          const zTitle = zTitleEl ? zTitleEl.textContent.trim() : `Зона ${rIdx + 1}`;
          const pill = document.createElement('button');
          pill.type = 'button';
          pill.className = `sova-zpill ${rIdx === 0 ? 'active' : ''}`;
          pill.textContent = zTitle;

          const card = document.createElement('div');
          card.className = `sova-zone-card ${rIdx === 0 ? 'active' : ''}`;
          const clone = rs.cloneNode(true);
          const ch = clone.querySelector('h4, h3');
          if (ch) ch.remove();
          card.append(...clone.childNodes);

          pill.addEventListener('click', () => {
            pills.querySelectorAll('.sova-zpill').forEach((b) => b.classList.remove('active'));
            cardsHolder.querySelectorAll('.sova-zone-card').forEach((c) => c.classList.remove('active'));
            pill.classList.add('active');
            card.classList.add('active');
          });

          pills.appendChild(pill);
          cardsHolder.appendChild(card);
        });
        incWrap.append(pills, cardsHolder);
        addTab('Что входит', incWrap);

        // Вкладка 2 — «Что не входит» и примечания
        if (exclUl) {
          const exclWrap = document.createElement('div');
          const card = document.createElement('div');
          card.className = 'sova-zone-card active';
          card.appendChild(exclUl.cloneNode(true));
          exclWrap.appendChild(card);
          notes.forEach((n) => exclWrap.appendChild(n));
          addTab('Не входит', exclWrap);
        }

        // Вкладка 3 — «Калькулятор» (все 12-20 позиций + калькулятор)
        addTab('Калькулятор', createCalculatorUI(id, parsedExtras), 'calc-tab');
      } else if (exclUl) {
        // Коммерческая услуга со структурой «Что входит» / «Что не входит» (+ опционально доп. работы)
        const incH3 = allH3.find((h) => /входит/i.test(h.textContent) && !/не входит/i.test(h.textContent));
        const incUl = incH3 ? incH3.nextElementSibling : null;

        const incWrap = document.createElement('div');
        const incCard = document.createElement('div');
        incCard.className = 'sova-zone-card active';
        if (incUl) incCard.appendChild(incUl.cloneNode(true));
        incWrap.appendChild(incCard);
        addTab('Что входит', incWrap);

        const exclWrap = document.createElement('div');
        const exclCard = document.createElement('div');
        exclCard.className = 'sova-zone-card active';
        exclCard.appendChild(exclUl.cloneNode(true));
        exclWrap.appendChild(exclCard);
        notes.forEach((n) => exclWrap.appendChild(n));
        addTab('Не входит', exclWrap);

        addTab('Калькулятор', createCalculatorUI(id, parsedExtras), 'calc-tab');
      } else {
        // Коммерческая / промышленная услуга без разделения
        const infoWrap = document.createElement('div');
        const origBody = dlg.querySelector('.dialog-body') || dlg.querySelector('.dialog-content') || dlg;
        const clone = origBody.cloneNode(true);
        clone.querySelectorAll('.dialog-close, h2, .dialog-header, .dialog-price, a.btn').forEach((el) => el.remove());
        const card = document.createElement('div');
        card.className = 'sova-zone-card active';
        card.append(...clone.childNodes);
        infoWrap.appendChild(card);
        addTab('Состав работ и условия', infoWrap);

        addTab('Калькулятор расчёта', createCalculatorUI(id, parsedExtras), 'calc-tab');
      }

      shell.append(head, tabsBar, bodyWrap);
      // Аккуратно сохраняем оригинальный DOM в template на случай редактирования, а в диалог ставим shell
      dlg.replaceChildren(shell);
    });
  }

  /* ==================== 5. ОТДЕЛЬНЫЙ КАЛЬКУЛЯТОР НА ГЛАВНОЙ ==================== */
  function initStandaloneCalculator() {
    const mount = document.getElementById('sova-main-calc-mount');
    if (!mount) return;

    const pills = document.createElement('div');
    pills.className = 'calc-service-pills';
    const holder = document.createElement('div');

    const ids = Object.keys(SERVICE_META);
    function selectService(svcId) {
      pills.querySelectorAll('.calc-svc-btn').forEach((b) => b.classList.toggle('active', b.dataset.svc === svcId));
      holder.replaceChildren(createCalculatorUI(svcId, EXTRA_CACHE[svcId] || []));
    }

    ids.forEach((svcId) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calc-svc-btn';
      btn.dataset.svc = svcId;
      btn.textContent = SERVICE_META[svcId].name;
      btn.addEventListener('click', () => selectService(svcId));
      pills.appendChild(btn);
    });

    mount.replaceChildren(pills, holder);
    selectService('detail-regular');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLogoAndMotion();
    enhanceServiceDialogs();
    initStandaloneCalculator();
  });
})();
