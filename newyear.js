'use strict';
/* С·О·В·А — Лёгкий новогодний декор (отключается удалением <script src="newyear.js">) */
(function () {
  if (document.body.dataset.nyInit) return;
  document.body.dataset.nyInit = '1';

  // 1. Тонкая светящаяся гирлянда по самому верху экрана
  const garland = document.createElement('div');
  garland.className = 'ny-garland-bar';
  garland.setAttribute('aria-hidden', 'true');
  const bulbs = [4, 11, 18, 25, 32, 39, 46, 53, 60, 67, 74, 81, 88, 95];
  const colors = ['#FFD37A', '#EE741F', '#FFF3C4', '#4EC5CF'];
  const dots = bulbs.map((x, i) => {
    const cx = x * 12;
    const cy = (i % 2 === 0) ? 10 : 14;
    const col = colors[i % colors.length];
    return `<g class="ny-bulb"><circle cx="${cx}" cy="${cy}" r="6.5" fill="${col}" opacity="0.28"/><circle cx="${cx}" cy="${cy}" r="2.7" fill="${col}"/></g>`;
  }).join('');
  garland.innerHTML = `<svg viewBox="0 0 1200 24" preserveAspectRatio="none"><path d="M0,3 Q75,17 150,4 T300,5 T450,4 T600,5 T750,4 T900,5 T1050,4 T1200,3" fill="none" stroke="rgba(7,85,100,0.22)" stroke-width="1.3"/>${dots}</svg>`;
  document.body.appendChild(garland);

  // 2. 12 лёгких плавных снежинок (без перегруза)
  const snow = document.createElement('div');
  snow.className = 'ny-snow-layer';
  snow.setAttribute('aria-hidden', 'true');
  const flakes = [
    { left: 5,  size: 16, dur: 17, delay: -2,  cls: '' },
    { left: 14, size: 12, dur: 21, delay: -9,  cls: 'ny-flake--warm', ch: '✦' },
    { left: 23, size: 15, dur: 19, delay: -14, cls: 'ny-flake--light' },
    { left: 34, size: 18, dur: 23, delay: -5,  cls: '' },
    { left: 45, size: 13, dur: 18, delay: -11, cls: 'ny-flake--light' },
    { left: 56, size: 12, dur: 22, delay: -3,  cls: 'ny-flake--warm', ch: '✦' },
    { left: 66, size: 17, dur: 20, delay: -15, cls: '' },
    { left: 76, size: 14, dur: 16, delay: -7,  cls: 'ny-flake--light' },
    { left: 86, size: 19, dur: 24, delay: -12, cls: '' },
    { left: 94, size: 15, dur: 19, delay: -4,  cls: 'ny-flake--light' },
  ];
  flakes.forEach((f) => {
    const el = document.createElement('span');
    el.className = `ny-flake ${f.cls}`.trim();
    el.textContent = f.ch || '❄';
    el.style.left = `${f.left}%`;
    el.style.fontSize = `${f.size}px`;
    el.style.animationDuration = `${f.dur}s`;
    el.style.animationDelay = `${f.delay}s`;
    snow.appendChild(el);
  });
  document.body.appendChild(snow);

  // 3. Деликатные ёлочные шары в фирменных цветах на тёмной полосе бизнеса и в контактах (только ПК)
  const baublesSvg = `<svg viewBox="0 0 110 118" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="nyBOr" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#FFB574"/><stop offset="55%" stop-color="#EE741F"/><stop offset="100%" stop-color="#A84007"/></radialGradient>
      <radialGradient id="nyBRed" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#F06A5E"/><stop offset="55%" stop-color="#B9251A"/><stop offset="100%" stop-color="#6F110B"/></radialGradient>
    </defs>
    <line x1="38" y1="0" x2="38" y2="42" stroke="rgba(255,222,160,0.65)" stroke-width="1.2"/>
    <line x1="76" y1="0" x2="76" y2="62" stroke="rgba(255,222,160,0.65)" stroke-width="1.2"/>
    <rect x="34.5" y="40" width="7" height="4.5" rx="1" fill="#E3B254"/>
    <circle cx="38" cy="57" r="13.5" fill="url(#nyBRed)"/>
    <circle cx="33" cy="51" r="2.8" fill="rgba(255,255,255,0.4)"/>
    <rect x="72" y="60" width="8" height="5" rx="1" fill="#E3B254"/>
    <circle cx="76" cy="79" r="16.5" fill="url(#nyBOr)"/>
    <path d="M63,79 Q76,86 89,79" fill="none" stroke="rgba(255,240,196,0.6)" stroke-width="1.5"/>
    <circle cx="70" cy="72" r="3.2" fill="rgba(255,255,255,0.42)"/>
  </svg>`;

  const bizBand = document.querySelector('.services-band--biz');
  if (bizBand) {
    const d = document.createElement('div');
    d.className = 'ny-baubles-corner';
    d.innerHTML = baublesSvg;
    bizBand.appendChild(d);
  }
  const contacts = document.querySelector('#contacts');
  if (contacts) {
    const d2 = document.createElement('div');
    d2.className = 'ny-baubles-corner';
    d2.innerHTML = baublesSvg;
    contacts.appendChild(d2);
  }
})();
