// Hashes contain only the current screen. Never persist identity data or the File.
let registrationLimit = 0,
  chosenCourse = '',
  paymentState = 'ready',
  formLanguage;
const registrationRoutes = ['', 'details', 'application', 'review', 'payment', 'complete'];
const registrationHash = (route) => '#/' + (en ? 'en/' : '') + 'registration' + (route ? '/' + route : '');

function invalidateApplication(from) {
  registrationLimit = Math.min(registrationLimit, from);
  delete draft.confirm;
  if (from === 0) {
    // A changed enrolment can introduce different terms or a swimming declaration.
    delete draft.fit;
    delete draft.terms;
  }
  paymentState = 'ready';
}
function openRegistration(route, replace = false) {
  const hash = registrationHash(route);
  if (location.hash !== hash) history[replace ? 'replaceState' : 'pushState'](null, '', hash);
  render();
  const title = $('#registration-title');
  title?.focus({ preventScroll: true });
  if (title && (step || basket.length)) title.scrollIntoView?.({ behavior: 'instant', block: 'start' });
}
function checkout(n, replace = false) {
  // Advancing is only called on a valid submission. Links and history cannot skip validation.
  if (n < 5) registrationLimit = Math.max(n, registrationLimit);
  openRegistration(registrationRoutes[n], replace);
}
function refreshRegistration(selector) {
  content.innerHTML = registrationView();
  if (selector) $(selector, content)?.focus({ preventScroll: true });
}
function syncDates(item) {
  const ids = offers[item.k].slice(2);
  if (!ids.includes(item.id)) item.id = ids[0];
  item.dates = Object.fromEntries(ids.map((id) => [id, item.dates?.[id] ?? starts(id)[0] ?? '']));
  item.n = starts(item.id).indexOf(item.dates[item.id]);
}
function datesReady() {
  return (
    basket.length &&
    !clashes() &&
    basket.every((it) => offers[it.k].slice(2).every((id) => starts(id).includes(courseDate(it, id))))
  );
}
function courseControls(it, i) {
  return `<label>${t('Πρόγραμμα', 'Programme')}<select data-change="k:${i}">${offerOptions(it.id, it.k, true)}</select></label>
  <div class="fields">${join(offers[it.k].slice(2), (id) => {
    const dates = starts(id),
      current = courseDate(it, id);
    return `<label>${t('Έναρξη', 'Start date')} · ${shortName(id)} *
    <select required data-change="date:${i}:${id}">
    ${dates.includes(current) ? '' : '<option value="">' + t('Επιλέξτε νέα ημερομηνία', 'Select a new date') + '</option>'}
    ${options(dates, current, formatISO)}</select></label>`;
  })}</div>`;
}
const exampleButton = () =>
  btn('example', t('Συμπλήρωση με δοκιμαστικά στοιχεία', 'Fill with sample data'), 'line');
const sportField = () =>
  !en && draft.level === 'sports' ? field('sport', 'Ειδικότητα ΣΕΦΑΑ (ΤΕΦΑΑ)', 'Speciality') : '';
function photoFields() {
  return `<div id="photo-fields">
    <p id="photo-help">${sectionCopy('Registration').photo}</p>
    <div class="fields" ${photo ? 'hidden' : ''}><label>${t('Αρχείο φωτογραφίας', 'Upload photo')} *
    <input id="photo" type="file" accept=".jpg,.jpeg,.png,.heic,image/jpeg,image/png,image/heic" aria-describedby="photo-help photo-status" ${photo ? '' : 'required'}></label>
    <label>${t('ή λήψη με κάμερα', 'or use camera')}
    <input id="selfie" capture="user" type="file" accept="image/*" aria-describedby="photo-help photo-status"></label></div>
    <div id="photo-status" role="status">${photo ? esc(photo.name) + ' · ' + btn('dropPhoto', t('Αφαίρεση φωτογραφίας', 'Remove photo'), 'line') : ''}</div>
    <div role="alert" id="photo-error"></div></div>`;
}
function selectPhoto(el) {
  const file = el.files[0];
  if (!file) return;
  if (
    !file.size ||
    file.size > 5 * 1024 * 1024 ||
    !/\.(jpe?g|png|heic)$/i.test(file.name) ||
    (file.type && !/^image\/(jpe?g|png|heic)$/i.test(file.type))
  ) {
    el.value = '';
    $('#photo-error').textContent = t(
      'Επιλέξτε φωτογραφία JPG, PNG ή HEIC έως 5 MB.',
      'Choose a JPG, PNG or HEIC photo up to 5 MB.',
    );
    return;
  }
  setPhoto(file);
}
function setPhoto(file) {
  invalidateApplication(2);
  photo = file;
  $('#photo-fields').outerHTML = photoFields();
  $(file ? '#photo-status button' : '#photo').focus({ preventScroll: true });
}
function chooseCourse(c) {
  return `<p class="registration-intro">${c.intro}</p>
    <details class="registration-prep"><summary>${t('Τι θα χρειαστείτε', 'What you’ll need')}</summary>${requiredItems(c)}</details>
    ${contactLine()}
    <p>${t('Καλωσορίσατε στην επίσημη φόρμα εγγραφής μαθητών της ΕΝΑΚ.', 'Welcome to the official Registration Form of the Hellenic Lifeguard Academy!')}</p>
    <fieldset class="registration-choices"><legend>${t('Τμήμα ΕΝΑΚ', 'ENAK Class you will attend')} *</legend>
    ${join(registrationChoices(), ([key, value, label]) => `<label><input required type="radio" name="course" value="${esc(value)}" data-offer="${key}" ${chosenCourse === key ? 'checked' : ''}><span>${label}</span></label>`)}
    </fieldset>
    <div class="registration-notes">${paragraphs(c.note0, c.note1)}</div>
    <div class="registration-actions">${basket.length ? btn('step:0', t('Πίσω', 'Back'), 'line') : ''}
    ${btn('registerClass', t('Συνέχεια', 'Continue') + icon('right'), 'btn')}</div>
    ${policyLinks(['training-terms', 'student-privacy', 'payment', 'refunds'], true)}`;
}
function requiredItems(c) {
  return (
    '<ul class="season-list">' + join(c.required.split(' · '), (text) => '<li>' + text + '</li>') + '</ul>'
  );
}
function registrationSummary(c, choosing) {
  if (choosing)
    return `<aside><div class="registration-info">
    <h2>${t('Τι θα χρειαστείτε πριν ξεκινήσετε την online εγγραφή', 'What you’ll need before you start your online registration')}</h2>
    ${requiredItems(c)}</div>
    ${join(['class', 'terms', 'gift', 'history'], (k) => '<div class="benefit"><h3>' + c[k + 'Title'] + '</h3>' + paragraphs(c[k + 'Body']) + '</div>')}</aside>`;
  return `<aside class="registration-order"><div class="registration-info" aria-live="polite">
    <h2>${t('Η εγγραφή σας', 'Your registration')}</h2>
    ${join(basket, (it) => `<div class="registration-product"><strong>${offerName(it.k)}</strong><p>${itemDates(it)}</p>${it.discount ? t('Με έκπτωση πισίνας · ', 'Pool discount applied · ') : ''}${money(subtotal(it))}</div>`)}
    <div class="sum">${t('Σύνολο', 'Total')}<strong>${money(total())}</strong></div></div>
    ${contactLine()}</aside>`;
}
function registrationProgress() {
  return `<ol class="registration-progress" aria-label="${t('Βήματα εγγραφής', 'Registration steps')}">
  ${join(phases(), (label, i) => {
    const text = '0' + (i + 1) + '<span>' + label + '</span>';
    return `<li ${i === step ? 'aria-current="step"' : ''}>${i < step ? btn('step:' + i, text, '', 'aria-label="' + label + '"') : '<div>' + text + '</div>'}</li>`;
  })}</ol>`;
}
function registrationForm() {
  const blocked = step === 0 && !datesReady();
  return `<form id="enrol" autocomplete="off">
    ${step === 1 || step === 2 ? '<p>' + t('Τα πεδία με * είναι υποχρεωτικά.', 'Fields marked * are required.') + '</p>' : ''}
    ${[listStep, studentStep, applicationStep, reviewStep][step]()}
    <div class="registration-actions">
      ${step ? btn('step:' + (step - 1), t('Πίσω', 'Back'), 'line') : ''}
      <strong class="registration-mobile-total">${t('Σύνολο', 'Total')} · ${money(total())}</strong>
      <button class="btn" ${blocked ? 'disabled' : ''}>${step === 3 ? t('Εικονική πληρωμή', 'Simulated payment') : t('Συνέχεια', 'Continue')}${icon('right')}</button>
    </div></form>`;
}
function registrationView() {
  const c = sectionCopy('Registration'),
    requested = registrationRoutes.indexOf(part);
  quickOrder = null;
  // Each edition has its own tax, address and education rules.
  if (formLanguage !== undefined && formLanguage !== en && registrationLimit > 1) {
    const details = document.createElement('form');
    details.innerHTML = studentStep();
    invalidateApplication(details.checkValidity() ? 2 : 1);
  }
  formLanguage = en;
  if (!datesReady()) invalidateApplication(0);
  const choosing = part === 'choose' && !!basket.length;
  step =
    requested === 5 && receipt
      ? 5
      : requested > 0 && requested < 5
        ? Math.min(requested, registrationLimit)
        : 0;
  const route = choosing ? 'choose' : registrationRoutes[step];
  if (part !== route) {
    part = route;
    history.replaceState(null, '', registrationHash(route));
  }
  const done = step === 5,
    picker = !done && (choosing || !basket.length);
  const heading = done ? t('Η δοκιμή ολοκληρώθηκε', 'Simulation complete') : c.title;
  const body = done
    ? confirmation()
    : picker
      ? chooseCourse(c)
      : step === 4
        ? paymentContent(null, paymentState)
        : registrationForm();
  return `<section class="wrap registration-page">
    ${eye(picker ? t('Online υποβολή 24/7', 'Online submission 24/7') : mark())}
    <h1 id="registration-title" tabindex="-1">${heading}</h1>
    ${done ? '' : registrationProgress()}
    <div class="registration-layout"><div>${done ? '' : warning()}${body}</div>
    ${done ? '' : registrationSummary(c, picker)}</div>
    <div class="registration-help"><h2>${t('Χρειάζεστε βοήθεια με την εγγραφή σας; Είμαστε εδώ για εσάς!', 'Need help with your registration? We’re here for you!')}</h2>${contactTools()}</div>
    </section>`;
}
