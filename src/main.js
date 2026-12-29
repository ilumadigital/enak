let disposeMotion, disposeGuide, disposeHero;
function render() {
  if(catalogueDay!==athensToday())tuition=loadCatalogue();
  endPractice();
  disposeHero?.();
  disposeMotion?.();
  disposeGuide?.();
  if (unmount) {
    unmount();
    unmount = null;
  }
  closePanel();
  activeMenu = '';
  filter = 'all';
  searchTerm = '';
  if (hosted && /^\/first-aid\/?$/.test(location.pathname)) {
    const lang=new URLSearchParams(location.search).get('lang')==='en'?'en/':'';
    const target=location.hash==='#workplace-first-aid'?'business':'aid';
    history.replaceState(null,'','/#/'+lang+target);
  }
  let path = editionRoute() || location.hash.replace(/^#\/?/, '');
  try {
    path = decodeURIComponent(path);
  } catch {
    path = 'error';
  }
  const [name, query] = path.split('?');
  en =
    name.startsWith('en/') ||
    new URLSearchParams(query || (name ? '' : location.search)).get('lang') === 'en';
  const slug = name.replace(/^en\//, '').replace(/\/$/, '');
  const bits = (Object.hasOwn(legacy, slug) ? legacy[slug] : slug).split('/');
  page = bits[0] || 'home';
  if (hosted && (page === 'login' || page === 'profile')) {
    location.replace('/myenak/');
    return;
  }
  part = bits[1] || '';
  if (!Object.hasOwn(labels, page) && page !== 'post') page = 'error';
  selectStories();
  document.querySelector('meta[data-article]')?.remove();
  document.documentElement.lang = en ? 'en' : 'el';
  document.title =
    (page === 'home' ? title() : page === 'post' ? tr(currentStory(part)?.name || '404') : L(page)) +
    ' — ' +
    mark();
  $('.skip').textContent = t('Μετάβαση στο περιεχόμενο', 'Skip to content');
  document.body.className = schools[page] ? 'school' : '';
  headerView();
  footerView();
  content.innerHTML =
    page === 'home'
      ? homeView()
      : page === 'classes'
        ? classPage()
        : page === 'schools'
          ? schoolsPage()
          : page === 'compare'
            ? comparePage()
            : schools[page]
              ? schoolPage(page)
              : otherPage(page);
  refreshPlan();
  const copy = document.querySelector('.native-copy');
  if (copy) loadBody(currentStory(part),copy);
  const article=$('.archive-body');
  if (article) readJournal(article);
  scrollTo({ top: 0, behavior: 'instant' });
  if(page==='aid' && part==='workplace-first-aid')$('#workplace-first-aid')?.scrollIntoView?.();
  if (document.activeElement?.matches(':focus-visible')) content.focus({ preventScroll: true });
  if (page === 'home' && !reduce.matches && !navigator.connection?.saveData) {
    const tube = $('#tube');
    try {
      unmount = mount(tube);
    } catch {
      tube.hidden = true;
    }
  }
  disposeHero = page === 'home' ? mountHero() : null;
  disposeMotion = mountMotion();
  disposeGuide = page === 'home' ? mountGuide() : null;
  pageMetadata();
}
function visit(id) {
  const hash = '#/' + (en ? 'en/' : '') + (id === 'home' ? '' : id);
  if (location.hash === hash) render();
  else location.hash = hash;
}
function applyFilter(id) {
  filter = id;
  $$('.chip[data-act^="filter:"]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.act === 'filter:' + id)),
  );
  $('#filtered').innerHTML = ['classes', 'home'].includes(page) ? dates(page === 'home') : mediaGrid();
}
function perform(a) {
  const [action, v, k, n] = a.split(':');
  if (['policyToggle', 'policySection', 'policyPrint', 'downloadNotice'].includes(action)) return policyAction(action, v);
  const i = +v;
  switch (action) {
    case 'quiz': {
      const area=$('#quick-body');
      area.innerHTML=quizStep(v,k);
      $('h3',area).focus({preventScroll:true});
      area.scrollIntoView?.({block:'nearest'});
      break;
    }
    case 'discountPool':
      addItem('pool','poolOnly',slot);
      $('[data-change^="discount:"]',panel)?.focus();
      break;
    case 'registerClass': {
      const course=$('input[name="course"]:checked');
      if(!course) { $('input[name="course"]').reportValidity(); break; }
      const code=course.dataset.offer;
      addItem(offers[code][2],code,0);
      break;
    }
    case 'find':
      $('#finder').innerHTML=finderStep(v?v.split(','):[]);
      $('#finder h2').focus();
      break;
    case 'study':
      practiceAction(v,k);
      break;
    case 'guideBook':
      $('#book-'+i).scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
      break;
    case 'instructors':
      moveFaculty(v);
      break;
    case 'menu':
      menuView();
      break;
    case 'section':
      showCategory(v);
      break;
    case 'backMenu':
      backToMenu();
      break;
    case 'mega':
      mega(v);
      break;
    case 'search':
      visit('search');
      break;
    case 'lang':
      en = !en;
      skipIntro();
      visit(page + (part ? '/' + part : ''));
      modalIntro();
      break;
    case 'cart':
      mega();
      if(!basket.length)visit('registration');
      else checkout(0);
      break;
    case 'skip':
      skipIntro();
      break;
    case 'replay':
      modalIntro();
      break;
    case 'close':
      closePanel();
      break;
    case 'scroll':
      $('#' + v).scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' });
      break;
    case 'pick':
      choose(v);
      break;
    case 'filter':
      applyFilter(v);
      break;
    case 'film':
      filmView(i);
      break;
    case 'stream':
      filmView(i, true);
      break;
    case 'photo':
      photoView(i);
      break;
    case 'person':
      person(i);
      break;
    case 'buy':
      addItem(v, k, +n);
      break;
    case 'remove':
      draft.confirm = false;
      basket.splice(i, 1);
      updateBadge();
      checkout(0);
      break;
    case 'step':
      checkout(i);
      break;
    case 'example':
      draft.confirm = false;
      sample();
      break;
    case 'dropPhoto':
      draft.confirm = false;
      photo = null;
      checkout(2);
      break;
    case 'retry':
      paymentView(quickOrder);
      break;
    case 'fail':
    case 'cancel':
      paymentView(quickOrder, action);
      break;
    case 'pay':
      simulate();
      break;
    case 'print':
      printDoc(v);
      break;
    case 'calendar':
      calendar();
      break;
    case 'forget':
      clearStudent();
      break;
    case 'fillLogin':
      fillLogin();
      break;
    case 'logout':
      logoutStudent();
      break;
    case 'officePreview':
      officePreview();
      break;
    case 'access':
      toggleAccess(v);
      break;
    case 'studentLibrary':
      closePanel();
      visit('profile/library');
      break;
    case 'complete':
      toggleLesson(v, +k);
      break;
    case 'answer':
      $('#result-'+k).textContent = v === 'yes' ? t('Σωστά!', 'Correct!') : t('Δοκίμασε ξανά.', 'Try again.');
      break;
    case 'accept':
      paymentView({ name: L('quote'), amount: 50000 });
      break;
    case 'bookLang': {
      const current=val('book-topic');
      bookLanguage = v;
      content.innerHTML = otherPage('books');
      $('#book-topic').value=current;
      planInput($('#book-topic'));
      break;
    }
    case 'book': {
      const [code, el, eng, cents, bi] = books[i];
      if (!cents || (bookLanguage==='both'&&!bi)) return;
      paymentView({
        name: bookLanguage === 'en' ? eng : el,
        amount: bookLanguage === 'both' && bi ? bi : cents,
      });
      break;
    }
  }
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-act],a');
  if (!e.target.closest('header') && activeMenu) mega();
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) closePanel();
  }
  if (!target) return;
  if (target.dataset.act) {
    perform(target.dataset.act);
    return;
  }
  if (target.classList.contains('skip')) {
    e.preventDefault();
    content.focus();
    return;
  }
  if (target.target !== '_blank' && target.hash?.startsWith('#/') && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    closePanel();
    mega();
    if (location.hash === target.hash) render();
    else location.hash = target.hash;
  }
});
document.addEventListener('keydown', (e) => {
  if (!intro.hidden) {
    skipIntro();
    if (e.key === 'Escape') return;
  }
  if (e.key === 'Escape' && activeMenu) mega();
  if (panel.open && $('.light', panel) && ['ArrowLeft', 'ArrowRight'].includes(e.key))
    photoView((+panel.dataset.photo + (e.key === 'ArrowRight' ? 1 : -1) + lightIds.length) % lightIds.length);
});
document.addEventListener('pointerover', (e) => {
  const b = e.target.closest('.pick');
  if (b && e.pointerType === 'mouse') choose(b.dataset.act.slice(5));
});
document.addEventListener('focusin', (e) => {
  const b = e.target.closest('.pick');
  if (b) choose(b.dataset.act.slice(5));
  if (!e.target.closest('header') && activeMenu) mega();
});
document.addEventListener('input', (e) => {
  const el = e.target;
  planInput(el);
  if (el.id === 'policy-query') filterPolicies(el.value);
  if (el.id === 'query') {
    searchTerm = el.value;
    $('#filtered').innerHTML = page === 'search' || page === 'sitemap' ? siteResults() : mediaGrid();
  }
  if (el.form?.id === 'enrol' && el.name && el.name !== 'confirm') draft.confirm = false;
  if (el.form?.id === 'enrol' && el.name) draft[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  if (el.name==='from'||el.name==='to') el.form.elements.to?.setCustomValidity('');
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.change) updateItem(el.dataset.change, el.value);
  if (el.id === 'offer' || el.id === 'slot') {
    const prior=bookingRoute(page,selectedOffer);
    selectedOffer = $('#offer').value;
    const route=bookingRoute(page,selectedOffer);
    slot = prior===route ? +$('#slot').value : 0;
    const facts = $$('.facts strong');
    facts[2].textContent = nextDate(route,slot);
    facts[3].textContent = displayPrice(selectedOffer);
    $$('.facts .fee-detail').forEach(el=>el.remove());
    $$('.season-prices [data-act^="buy:"]').forEach(button=>{
      const [action,id,k]=button.dataset.act.split(':');
      button.dataset.act=[action,id,k,slot].join(':');
    });
    $('#booking').innerHTML = booking(page);
    $('.fixedbuy').innerHTML = bottomBuy(page);
    $('.school-top .actions .btn').outerHTML = buy(page,selectedOffer,slot);
    $('#' + el.id).focus({ preventScroll: true });
  }
  if (el.form?.id === 'enrol' && ['invoice', 'level'].includes(el.name)) {
    const y = panel.scrollTop;
    draft[el.name] = el.value;
    if(el.name==='level' && el.value!=='sports')delete draft.sport;
    checkout(2);
    panel.scrollTop = y;
    $('[name="' + el.name + '"]', panel).focus({ preventScroll: true });
  }
  if (el.id === 'photo'||el.id==='selfie') {
    draft.confirm = false;
    const file = el.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024 || !/[.](jpe?g|png|heic)$/i.test(file.name)) {
      el.value = '';
      $('#photo').required = !photo;
      el.setCustomValidity(t('Επίλεξε JPG, PNG ή HEIC έως 5 MB.', 'Choose a JPG, PNG or HEIC up to 5 MB.'));
      el.reportValidity();
      el.setCustomValidity('');
      return;
    }
    el.setCustomValidity('');
    photo = { name: file.name };
    const y = panel.scrollTop;
    checkout(2);
    panel.scrollTop = y;
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'enrol') {
    if (!basket.length || clashes()) return;
    if (step < 3) checkout(step + 1);
    else if (step === 3) paymentView();
  }
  if (e.target.id === 'student-login') loginStudent(e.target);
  if (e.target.id === 'other') submitOther(e.target);
});
panel.addEventListener('close', () => {
  if (!panel.open) {
    ++attempt;
    panel.replaceChildren();
  }
});
addEventListener('afterprint', () => $('#paper').replaceChildren());
addEventListener('hashchange', render);
addEventListener('pageshow', event=>{
  if(event.persisted && catalogueDay!==athensToday() && !panel.open)render();
});
addEventListener('scroll', scrollHeader, { passive: true });
addEventListener('resize', () => {
  if (activeMenu && mobile.matches) mega();
  if (panel.open && $('.categories') && !$('.sublevel')) {
    showCategory('schools', false);
  }
});
document.addEventListener(
  'error',
  (e) => {
    const im = e.target;
    if (im.tagName !== 'IMG') return;
    if (im.classList.contains('brand')) {
      im.replaceWith(Object.assign(document.createElement('strong'), { textContent: mark() }));
      return;
    }
    if (im.classList.contains('background') && im.getAttribute('src') !== heroImg) {
      im.src = heroImg;
    } else im.style.visibility = 'hidden';
  },
  true,
);
reduce.addEventListener?.('change', () => {
  if (reduce.matches) {
    skipIntro();
    disposeMotion?.();
    unmount?.();
    unmount = disposeMotion = null;
  } else disposeMotion = mountMotion();
});
function startWebsite() {
  render();
  if (!panel.open) modalIntro();
  else skipIntro();
  window.enakReady = true;
}
if (hosted) loadContent().then(startWebsite);
else startWebsite();

// Preserve keyboard focus cues without drawing a ring on every touch or click.
document.addEventListener('pointerdown', () => document.documentElement.classList.add('pointer-mode'), true);
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow'))
      document.documentElement.classList.remove('pointer-mode');
  },
  true,
);
