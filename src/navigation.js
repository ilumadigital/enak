// A two-level menu. Both levels share the viewport on wide screens.
const navFeatures = {
  schools: ['classes', 40],
  academy: ['team', 49],
  services: ['quote', 59],
  office: ['registration', 65],
  career: ['jobsBeach', 90],
  explore: ['gallery', 45],
  eclass: ['login', 76],
  support: ['contact', 94],
  legal: ['payment', 47],
};
function accountLink() {
  const name = signedIn ? t('Ο χώρος μου', 'My space') : t('Σύνδεση', 'Sign in');
  return link(
    signedIn ? 'profile' : 'login',
    icon('user') + '<span>' + name + '</span>',
    'navitem account-link',
  );
}
function menuView() {
  mega();
  show(
    `<div class="wrap menu-shell">
    <div class="menu-head">${link('home', img(logo, mark(), 'brand', true), 'logolink')}
    <h2 id="dialogTitle">${t('Μενού', 'Menu')}</h2><div class="spacer"></div>
    ${accountLink()}${btn('search', icon('search'), 'round', 'aria-label="' + L('search') + '"')}${closeBtn()}</div>
    <div class="menu-body"><nav class="categories" aria-label="${t('Ενότητες', 'Sections')}">
    <div class="quick-schools">${join(schoolIds.slice(0, 3), (id) => link(id, img(schools[id].img, '', '', true) + shortName(id)))}</div>
    <div class="category-list">${join(Object.keys(groups), (id) => btn('section:' + id, L(id) + icon('right'), 'category', 'aria-controls="directory"'))}</div></nav>
    <div id="directory"></div></div>
    <div class="menu-foot">${link('home')}${link('classes')}${link('contact')}<div class="spacer"></div>${btn('cart', cartLabel(), 'line')}</div></div>`,
    'navigation',
  );
  showCategory('schools', false);
}
function showCategory(id, open = true) {
  if (!Object.hasOwn(groups, id) || !$('#directory')) return;
  const [feature, image] = navFeatures[id];
  const box = $('#directory');
  $('.menu-body').classList.toggle('sublevel', open);
  $$('.category').forEach((b) =>
    b.setAttribute(
      'aria-expanded',
      b.dataset.act === 'section:' + id && (open || !mobile.matches) ? 'true' : 'false',
    ),
  );
  box.innerHTML = `<div class="subnav">
    <div>${btn('backMenu', icon('back') + t('Πίσω', 'Back'), 'back-level')}
    ${link(id, L(id) + icon('right'), 'chapter')}</div>
    <div class="chapter-links">${allLink(groups[id])}</div></div>
    ${link(feature, img(image, '', '', true) + '<span>' + L(feature) + icon('right') + '</span>', 'menu-photo')}`;
  if (open && mobile.matches) $('.back-level').focus({ preventScroll: true });
}
function backToMenu() {
  const last = $('.category[aria-expanded=true]');
  showCategory('schools', false);
  last?.focus({ preventScroll: true });
}

let signedIn = false;
