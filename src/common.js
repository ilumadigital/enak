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
const logo = uploads + '2024/03/ENAK.png',
  heroImg = uploads + '2021/12/a-89.jpg';
const panel = $('#panel'),
  content = $('main'),
  header = $('header'),
  intro = $('#intro');
const mobile = matchMedia('(max-width:760px)'),
  reduce = matchMedia('(prefers-reduced-motion: reduce)');
const img = (n, alt = '', cls = '', priority = false) =>
  `<img class="${cls}" alt="${esc(alt)}" src="${images[n] ? uploads + images[n] : n}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const icons = {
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
const link = (id, txt = L(id), cls = '') =>
  id === 'shop'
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
const allLink = (ids) => join(ids, (x) => link(x));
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
const dateText = (day, mini = false) =>
  new Intl.DateTimeFormat(en ? 'en-GB' : 'el-GR', {
    day: 'numeric',
    month: mini ? 'short' : 'long',
    ...(!mini ? { year: 'numeric' } : {}),
  }).format(new Date(2027, 0, day));
const officeAddress = () => t('Μαντζαγριωτάκη 72, Καλλιθέα 176 72', '72 Mantzagriotaki St, Kallithea 176 72');
const officeMap = () =>
  ext(
    'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(officeAddress()),
    t('Οδηγίες στον χάρτη', 'Get directions'),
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
function headerView() {
  header.innerHTML = `<nav class="wrap">${link('home', img(logo, mark(), 'brand', true), 'logolink')}
 ${btn('menu', icon('menu') + t('Μενού', 'Menu'), 'navitem menu', 'aria-haspopup="dialog"')}
 ${btn('mega:schools', L('schools'), 'navitem desktop', 'aria-expanded="false" aria-controls="mega"')}
 ${btn('mega:services', L('services'), 'navitem desktop', 'aria-expanded="false" aria-controls="mega"')}
 ${link('eclass', 'eClass', 'navitem desktop')}<div class="spacer"></div>
 ${btn('lang', t('EN', 'EL'), 'navitem language', 'aria-label="' + t('English', 'Ελληνικά') + '"')}
 ${btn('cart', cartLabel(), 'btn join')}</nav><div id="mega" hidden></div>`;
  header.className = page === 'home' || schools[page] ? 'overlay' : 'flat';
  scrollHeader();
}
function scrollHeader() {
  header.classList.toggle('scrolled', scrollY > 45);
}
function cartLabel() {
  return (
    (basket.length ? t('Λίστα', 'List') + ' (' + basket.length + ')' : L('registration')) + icon('right')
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
  box.innerHTML = `<div class="wrap fly">${join(ids, (id, i) => link(id, img(school ? schools[id].img : [59, 90, 94, 76][i], L(id), '', true) + shortName(id)))}<div class="flylinks">${more(type, t('Όλες οι ', 'All ') + L(type).toLowerCase())}${more(school ? 'classes' : 'quote')}</div></div>`;
}
function menuView() {
  mega();
  show(
    `<div class="wrap">${bar(t('Μενού', 'Menu'))}<div class="phone-schools">${join(schoolIds.slice(0, 3), (id) => link(id, img(schools[id].img, shortName(id)) + shortName(id)))}</div><div class="menu-grid"><div>${join(['home', 'schools', 'classes', 'academy', 'services', 'career', 'contact'], (id) => link(id))}
 ${btn('search', icon('search') + L('search'), 'line')}</div><div class="menu-sub">${join(['schools', 'academy', 'office', 'explore', 'eclass', 'support'], (id) => `<div><strong>${link(id)}</strong>${allLink(groups[id].slice(0, 6))}</div>`)}</div></div></div>`,
    'navigation',
  );
}
function footerView() {
  $('#footer').innerHTML =
    `<div class="wrap"><div class="closing">${link('home', img(logo, mark(), 'brand'))}<h2>${t('Έτοιμος για το νερό;', 'Ready for the water?')}</h2>${btn('cart', L('registration') + icon('right'), 'btn')}</div>
 <div class="footgrid"><div><strong>${mark()}</strong><p>${officeAddress()}</p>${phone}${email}<p>${t('Δευτέρα – Παρασκευή', 'Monday – Friday')}<br>10:00 – 18:00</p>${officeMap()}</div>
 ${join(Object.entries(groups), ([id, ids]) => `<div><strong>${link(id)}</strong>${allLink(ids)}</div>`)}</div>
 <div class="bottom"><span>© 2026 ENAK</span>${btn('replay', t('Επανάληψη εισαγωγής', 'Replay intro'))}${ext('https://iluma.gr/', 'ILUMA Digital Agency', '')}</div></div>`;
}
function cover(category, heading, n, sub = '', cta = '') {
  return `<section class="cover">${img(n, '', 'background', true)}<div class="wrap">${eye(category)}<h1>${heading}</h1>${sub ? '<p>' + sub + '</p>' : ''}${cta}</div></section>`;
}
function pageTitle(name, k = mark(), text = '') {
  return `<div class="wrap pagetitle">${eye(k)}<h1>${name}</h1>${text ? '<p>' + text + '</p>' : ''}</div>`;
}
function modalIntro() {
  skipIntro();
  if (reduce.matches || !Element.prototype.animate) return;
  const words = en ? ['HELLENIC', 'LIFEGUARD', 'ACADEMY'] : ['ΕΛΛΗΝΙΚΗ', 'ΝΑΥΑΓΟΣΩΣΤΙΚΗ', 'ΑΚΑΔΗΜΙΑ'];
  const brand = mark();
  const token = ++introToken;
  intro.innerHTML = `<div class="edge"><span>${mark()} / ${t('ΑΘΗΝΑ', 'ATHENS')}</span>${btn('skip', t('Παράλειψη', 'Skip'))}</div>
 <div class="phrase" aria-label="${words.join(' ')}">${join(words, (w, i) => '<span><b>' + w[0] + '</b>' + (i === 2 ? '<b>' + w[1] + '</b>' : '') + '<i>' + w.slice(i === 2 ? 2 : 1) + '</i></span>')}</div>
 <div class="acronym" aria-hidden="true">${join([...brand], (l) => '<b>' + l + '</b>')}</div>
 <div class="edge lower"><span>${t('ΑΠΟ ΤΟ 1996', 'SINCE 1996')}</span><span>${t('ΦΟΡΤΩΣΗ', 'LOADING')} <output>0%</output></span></div><div class="progress"></div>`;
  intro.hidden = false;
  const ease = 'cubic-bezier(.76,0,.2,1)';
  const a = performance.now();
  function frame(now) {
    if (token !== introToken) return;
    $('output', intro).textContent = Math.min(100, Math.round((now - a) / 18)) + '%';
    if (now - a < 1850) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(() => {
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
            color: '#fff',
          },
        ],
        { duration: 700, delay: 80, easing: ease, fill: 'forwards' },
      );
    });
  }, 730);
  setTimeout(() => {
    if (token === introToken)
      intro.animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], {
        duration: 530,
        easing: ease,
        fill: 'forwards',
      }).onfinish = () => {
        if (token === introToken) skipIntro();
      };
  }, 1820);
}
let introToken = 0;
function skipIntro() {
  ++introToken;
  intro.hidden = true;
  intro.getAnimations?.().forEach((a) => a.cancel());
  intro.replaceChildren();
}
