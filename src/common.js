const $ = (s, root = document) => root.querySelector(s),
  $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ς', 'σ');
const join = (arr, fn) => arr.map(fn).join('');
const panel = $('#panel'),
  content = $('main'),
  announcement = $('#announcement'),
  header = $('header'),
  intro = $('#intro');
const mobile = matchMedia('(max-width:760px)'),
  reduce = matchMedia('(prefers-reduced-motion: reduce)');
function imageUrl(ref) {
  if (typeof ref === 'number' && images[ref]) return fileUrl(images[ref]);
  if (typeof ref === 'string' && /^\/content\.php\?media=[1-9]\d*$/.test(ref)) return ref;
  return heroImg;
}
const img = (n, alt = '', cls = '', priority = false) =>
  `<img class="${cls}" alt="${esc(alt)}" src="${esc(imageUrl(n))}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const icons = {
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  document: 'M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8 M8 16h6',
  calendar: 'M3 5h18v16H3z M7 2v6 M17 2v6 M3 11h18 M7 15h4',
  book: 'M12 6C9 4 5 4 2 4v14c3 0 7 0 10 2 3-2 7-2 10-2V4c-3 0-7 0-10 2v14',
  logout: 'M10 3H4v18h6 M9 12h12m-5-5 5 5-5 5',
  right: 'M3 12h17m-6-6 6 6-6 6',
  down: 'M12 2v20m-5-5 5 5 5-5',
  close: 'M5 5l14 14m0-14L5 19',
  menu: 'M1 9h22M1 15h22',
  plus: 'M4 12h16M12 4v16',
  back: 'M21 12H3m6 6-6-6 6-6',
  search: 'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  tick: 'M4 13l5 5L21 6',
  check: 'M3 12l6 6L21 6',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
const icon = (id) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="${icons[id]}"/></svg>`;
const btn = (a, txt, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-act="${a}" ${attrs}>${txt}</button>`;
const onAcademyDomain = /^(?:www\.)?enak\.gr$/.test(location.hostname);
const hosted = location.protocol === 'https:' || location.protocol === 'http:';
const link = (id, txt = L(id), cls = '') =>
  hosted && /^(login|profile)(\/|$)/.test(id)
    ? '<a href="/myenak/" class="' + cls + '">' + txt + '</a>'
    : id === 'shop'
      ? ext('https://shop.enak.gr/', txt, cls)
      : `<a href="#/${en ? 'en/' : ''}${id === 'home' ? '' : id}" class="${cls}">${txt}</a>`;
const ext = (url, txt, cls = 'line') =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${txt}</a>`;
const source = (path, txt = t('Στην ΕΝΑΚ', 'Open ENAK')) => ext('https://enak.gr/' + path + '/', txt);
const eye = (s) => `<div class="eyebrow">${s}</div>`;
const head = (k, h, p = '') =>
  `<div class="section-title">${eye(k)}<h2>${h}</h2>${p ? '<p>' + p + '</p>' : ''}</div>`;
const more = (id, txt = L(id)) => link(id, txt + icon('right'), 'line');
const closeBtn = () => btn('close', icon('close'), 'round', 'aria-label="' + t('Κλείσιμο', 'Close') + '"');
const allLink = (ids) => join(ids, (x) => navTarget(x));
const rowLinks = (ids) => `<div class="linkrows">${join(ids, (id) => link(id, L(id) + icon('right')))}</div>`;
const fold = (q, a, open = false) =>
  `<details ${open ? 'open' : ''}><summary>${q}${icon('plus')}</summary><div>${a}</div></details>`;
const note = () => `<small class="note">${demo()}</small>`;
const shortName = (id) =>
  id === 'beach'
    ? tr(albums[0])
    : id === 'pool'
      ? tr(albums[1])
      : id === 'boat'
        ? t('Ταχύπλοο', 'Powerboat')
        : id === 'swim'
          ? t('Κολύμβηση', 'Swimming')
          : L(id);
const play = (i, txt = t('Δες την ταινία', 'Watch the film')) =>
  btn('film:' + i, '<i class="play"></i>' + txt, 'film');
const officeAddress = () => t('Μαντζαγριωτάκη 72, Καλλιθέα 176 72', '72 Mantzagriotaki St, Kallithea 176 72');
const officeMap = () =>
  ext(
    'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(officeAddress()),
    t('Οδηγίες στον χάρτη', 'Get Directions (Google Maps)'),
  );
const phone = '<a href="tel:+302109575470">+30 210 9575 470</a>';
const email = '<a href="mailto:info@enak.gr">info@enak.gr</a>';
let page = 'home',
  part = '',
  unmount,
  activeMenu = '',
  selected = 'beach',
  filter = 'all',
  selectedOffer,
  slot = 0,
  searchTerm = '',
  bookLanguage = 'el';
function show(html, cls = 'sheet') {
  if (!panel.open) panel.showModal();
  panel.className = cls;
  panel.innerHTML = html;
  panel.scrollTop = 0;
  const target = $('#dialogTitle', panel);
  if (target) {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}
function closePanel() {
  if (panel.open) panel.close();
  panel.innerHTML = '';
  panel.className = '';
}
function bar(txt) {
  return `<div class="modalbar"><h2 id="dialogTitle">${txt}</h2>${closeBtn()}</div>`;
}
function sizeAnnouncement() {
  const height = announcement?.getBoundingClientRect().height ?? 0;
  content.style.setProperty('--notice-height', height + 'px');
}

// Use the measured copy, including wrapped actions, rather than a character limit.
function fitPageCover() {
  const cover = $('h1', content)?.closest('.cover');
  if (!cover || !cover.offsetWidth) return;
  const school = cover.closest('.school-top');
  const bar = school && $('.fixedbuy', content);
  const available = document.documentElement.clientHeight -
    (announcement?.getBoundingClientRect().height || 0) -
    (school ? 0 : header.getBoundingClientRect().height);
  const buyHeight = bar ? bar.getBoundingClientRect().height : 0;
  const fits = (limit) => cover.getBoundingClientRect().height <= limit + 0.5;

  delete cover.dataset.fit;
  if (fits(available - buyHeight)) return;
  cover.dataset.fit = 'compact';
  if (fits(available - buyHeight)) return;
  // The hero already has a purchase button. Delay the duplicate on short screens.
  if (buyHeight) {
    cover.dataset.fit = 'short';
    if (fits(available)) return;
  }
  cover.dataset.fit = 'tight';
}
function headerView() {
  if (announcement) announcement.innerHTML = topNotice();
  document.body.classList.toggle('winter',page==='home'&&decorated());
  header.innerHTML = `<nav class="wrap">${link('home', seasonLogo(), 'logolink')}
 ${btn('menu', icon('menu') + t('Μενού', 'Menu'), 'navitem menu', 'aria-haspopup="dialog"')}
 ${btn('mega:schools', L('schools'), 'navitem desktop', 'aria-expanded="false" aria-controls="mega"')}
 ${btn('mega:services', L('services'), 'navitem desktop', 'aria-expanded="false" aria-controls="mega"')}
 ${link('eclass', 'eClass', 'navitem desktop')}<div class="spacer"></div>${accountLink()}
 ${btn('lang', t('EN', 'EL'), 'navitem language', 'aria-label="' + t('English', 'Ελληνικά') + '"')}
 ${btn('cart', cartLabel(), 'btn join')}</nav><div id="mega" hidden></div>`;
  header.className = page === 'home' || schools[page] ? 'overlay' : 'flat';
  sizeAnnouncement();
  scrollHeader();
}
function scrollHeader() {
  header.classList.toggle('scrolled', scrollY > 45);
}
function cartLabel() {
  return (
    (basket.length ? L('registration') + ' (' + basket.length + ')' : L('registration')) + icon('right')
  );
}
function updateBadge() {
  const b = $('.join');
  if (b) b.innerHTML = cartLabel();
}
function mega(type) {
  const active = type && activeMenu !== type ? type : '';
  activeMenu = active;
  const box = $('#mega');
  box.hidden = !active;
  header.classList.toggle('opened', !!active);
  $$('[aria-controls="mega"]').forEach((b) =>
    b.setAttribute('aria-expanded', b.dataset.act === 'mega:' + active),
  );
  if (!active) return;
  const school = type === 'schools',
    ids = school ? schoolIds : ['hotels', 'municipal', 'coverage', 'business'];
  box.innerHTML = `<div class="wrap fly">${join(ids, (id, i) => navTarget(id, img(school ? schools[id].img : [59, 90, 94, 76][i], L(id), '', true) + shortName(id)))}<div class="flylinks">${more(type, t('Όλες οι ', 'All ') + L(type).toLowerCase())}${more(school ? 'classes' : 'quote')}</div></div>`;
}
function footerView() {
  $('#footer').innerHTML =
    `<div class="wrap">${contactLine()}<div class="closing">${link('home', seasonLogo())}<h2>${t('Έτοιμος για το επόμενο βήμα;', 'Ready for your next step?')}</h2>${primary('registration',L('registration'))}</div>
 <div class="footgrid"><div><strong>${mark()}</strong><p>${officeAddress()}</p>${phone}${email}<p>${t('Δευτέρα–Παρασκευή','Monday–Friday')}<br>10:00–18:00</p>${officeMap()}</div>
 ${join(Object.entries(groups), ([id, ids]) => `<div><strong>${link(id)}</strong>${allLink(ids)}</div>`)}</div>
 <div class="footer-resources">${footerResources()}</div>
 <div class="bottom"><span>&copy; Copyright ${athensToday().slice(0,4)} ${title()} · ${t('Με την επιφύλαξη παντός δικαιώματος','All rights reserved')}</span>${btn('replay', t('Επανάληψη εισαγωγής', 'Replay intro'))}${ext('https://iluma.gr/', 'ILUMA Digital Agency', '')}</div></div>`;
}
function cover(category, heading, n, sub = '', cta = '', tag = 'h1') {
  return `<section class="cover">${img(n, '', 'background', true)}<div class="wrap">${eye(category)}<${tag}>${heading}</${tag}>${sub ? '<p>' + sub + '</p>' : ''}${cta}</div></section>`;
}
function pageTitle(name, k = mark(), text = '') {
  return `<div class="wrap pagetitle">${eye(k)}<h1>${name}</h1>${text ? '<p>' + text + '</p>' : ''}</div>`;
}
function modalIntro() {
  if (reduce.matches || !Element.prototype.animate) return skipIntro();
  if (intro.hidden || intro.dataset.lang !== (en ? 'en' : 'el')) paintIntro(en);
  const token = ++introToken;
  const ease = 'cubic-bezier(.76,0,.2,1)';
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const hero = $('main .background');
  const ready = Promise.allSettled([document.fonts?.ready, hero?.decode?.()]);
  // Avoid trapping the user behind a failed image request.
  const exit = Promise.all([pause(1820), Promise.race([ready, pause(4100)])]);
  Promise.all([pause(730), Promise.race([document.fonts?.ready, pause(850)])]).then(() => {
    if (token !== introToken) return;
    const targets = $$('.acronym b');
    $$('.phrase i').forEach((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-.3em)' }], {
        duration: 280,
        fill: 'forwards',
      }),
    );
    $$('.phrase b').forEach((el, i) => {
      const r = el.getBoundingClientRect(),
        to = targets[i].getBoundingClientRect();
      const x = to.x + to.width / 2 - r.x - r.width / 2,
        y = to.y + to.height / 2 - r.y - r.height / 2;
      el.animate(
        [
          { transform: 'none' },
          {
            transform: 'translate(' + x + 'px,' + y + 'px) scale(' + to.height / r.height + ')',
            color: i === 0 ? '#bf1e2e' : '#171717',
          },
        ],
        { duration: 700, delay: 80, easing: ease, fill: 'forwards' },
      );
    });
  });
  exit.then(() => {
    if (token === introToken)
      intro.animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], {
        duration: 530,
        easing: ease,
        fill: 'forwards',
      }).onfinish = () => {
        if (token === introToken) skipIntro();
      };
  });
}
let introToken = 0;
function skipIntro() {
  ++introToken;
  intro.hidden = true;
  intro.getAnimations?.().forEach((a) => a.cancel());
  intro.replaceChildren();
}
