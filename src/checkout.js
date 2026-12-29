// Session memory only. No payment SDK, card fields, storage or form submission.
let basket = [],
  draft = {},
  photo = null,
  step = 0,
  receipt = null,
  attempt = 0,
  quickOrder = null;
const subtotal = (it) => price(it.k, !!it.discount);
const total = () => basket.reduce((sum, it) => sum + subtotal(it), 0);
const warning = () =>
  `<div class="notice">${t('Δοκιμή μόνο με πλασματικά στοιχεία. Δεν γίνεται αποστολή, κράτηση ή χρέωση.', 'Use fictional details only. Nothing is sent, booked or charged.')}</div>`;
const phases = () => [
  t('Λίστα', 'List'),
  t('Στοιχεία', 'Details'),
  t('Αίτηση', 'Application'),
  t('Έλεγχος', 'Review'),
  t('Πληρωμή', 'Payment'),
];
function addItem(id, k, n) {
  id=bookingRoute(id,k);
  if (officeOnly(k) || !starts(id)[n]) {
    closePanel();
    visit('interest/'+id);
    return;
  }
  if (k==='coastBoat') k='coast';
  draft.confirm = false;
  const old = basket.find((it) => it.k === k);
  if (old) {
    old.n = n;
    old.id = id;
  } else basket.push({ id, k, n, discount: '' });
  updateBadge();
  checkout(0);
}
function clashes() {
  return basket.some((it, i) =>
    basket.slice(i + 1).some((other) => offers[it.k].slice(2).some((p) => has(other.k, p))),
  );
}
function courseDate(it,id) {
  return !it.id || it.id===id ? starts(id)[it.n] || '' : '';
}
function itemDates(it) {
  return offers[it.k]
    .slice(2)
    .map(
      (id) => shortName(id) + ' · ' + formatISO(courseDate(it,id)),
    )
    .join('<br>');
}
function basketItem(it, i, edit) {
  const s = schools[it.id],
    k = it.k;
  return `<article class="orderitem"><div class="orderhead">${img(s.img, shortName(it.id), '', true)}<div><small>${L(it.id)}</small><h3>${offerName(k)}</h3></div>${edit ? btn('remove:' + i, icon('close'), 'round', 'aria-label="' + t('Αφαίρεση', 'Remove') + ' ' + offerName(k) + '"') : ''}</div>
 ${edit ? `<div class="fields"><label>${t('Τμήμα ΕΝΑΚ', 'Programme')}<select data-change="k:${i}">${offerOptions(it.id, k, true)}</select></label><label>${t('Ημερομηνία', 'Date')}<select data-change="n:${i}">${slotOptions(it.id, it.n)}</select></label></div>` : ''}
 ${!edit || offers[k].length > 3 ? '<p>' + itemDates(it) + '</p>' : ''}
 ${has(k, 'pool') && edit ? `<label>${t('Έκπτωση στα δίδακτρα πισίνας · Με αποδεικτικό', 'Pool tuition discount · Proof required')}<select data-change="discount:${i}">${options(['', 'student', 'unemployed', 'family', 'uniform'], it.discount, (x) => ({ '': t('Χωρίς έκπτωση', 'No discount'), student: t('Φοιτητής', 'Student'), unemployed: t('Άνεργος', 'Unemployed'), family: t('Πολύτεκνος', 'Large family'), uniform: t('Ένστολος', 'Uniformed service') })[x])}</select></label>` : ''}
 ${fees(k, it.discount)}${feeNotes(k)}${paymentTerms(k,!!it.discount)}
 </article>`;
}
const pickProgram = () =>
  `<div class="mini-courses">${join(schoolIds.filter(id=>!officeOnly(schools[id].options[0])), (id) => btn('buy:' + id + ':' + schools[id].options[0] + ':0', img(schools[id].img) + '<span>' + L(id) + '<small>' + coursePrice(id) + '</small></span>' + icon('plus')))}</div>`;
function listStep() {
  return basket.length
    ? join(basket, (it, i) => basketItem(it, i, true)) +
        fold(t('Πρόσθεσε πρόγραμμα', 'Add a course'), pickProgram()) +
        (clashes()
          ? '<p class="red">' +
            t(
              'Δύο επιλογές περιέχουν την ίδια σχολή. Αφαίρεσε τη μία για να μη χρεωθεί δύο φορές.',
              'Two items cover the same course. Remove one to avoid paying twice.',
            ) +
            '</p>'
          : '')
    : `<h3>${t('Διάλεξε σχολή', 'Choose a course')}</h3>${note()}${pickProgram()}<div class="actions">${more('schools')}${more(signedIn ? 'profile' : 'login')}</div>`;
}

function field(name, el, english, type = 'text', required = true, extra = '', placeholder = '') {
  const val = draft[name] ?? '',
    label = t(el, english),
    req = required ? 'required' : '';
  const body = Array.isArray(type)
    ? `<select name="${name}" ${req}><option value="">${t('Επίλεξε', 'Select')}</option>${join(type, ([key, a, b]) => `<option value="${key}" ${key === val ? 'selected' : ''}>${t(a, b)}</option>`)}</select>`
    : type === 'textarea'
      ? `<textarea rows="3" name="${name}" ${req}>${esc(val)}</textarea>`
      : `<input type="${type}" name="${name}" value="${esc(val)}" placeholder="${esc(placeholder)}" ${req} ${extra}>`;
  return '<label>' + label + (required ? ' *' : '') + body + '</label>';
}
const yesno = [
  ['yes', 'Ναι', 'Yes'],
  ['no', 'Όχι', 'No'],
];
const tick = (name, caption, required = true) =>
  `<label class="tick"><input type="checkbox" name="${name}" ${draft[name] ? 'checked' : ''} ${required ? 'required' : ''}><span>${caption}${required ? ' *' : ''}</span></label>`;
const afm = 'inputmode="numeric" pattern="[0-9]{9}" maxlength="9"';
const telpattern = 'pattern="[+]?[0-9 ]{7,18}"';
function adultCutoff() {
  const [year,m,d]=athensToday().split('-').map(Number);
  return new Date(Date.UTC(year-18,m-1,Math.min(d,new Date(Date.UTC(year-18,m,0)).getUTCDate()))).toISOString().slice(0,10);
}
function studentStep() {
  const placeholder = t('ΚΕΦΑΛΑΙΑ ΕΛΛΗΝΙΚΑ', 'AS ON ID');
  return `${btn('example', t('Συμπλήρωση με δοκιμαστικά στοιχεία', 'Fill in sample details'), 'line')}
 <p>${t('Η δοκιμαστική εγγραφή δεν δημιουργεί λογαριασμό MyENAK.', 'This demo enrolment does not create a MyENAK account.')}</p>
 ${fold(t('Πριν από την εγγραφή', 'Before you enrol'),
   '<p>' + t('Τι θα χρειαστείτε πριν ξεκινήσετε την online εγγραφή:', "What you'll need before you start your online registration:") + '</p>'
   + '<ul class="enrol-checklist">' + join([
     ['Αστυνομική Ταυτότητα ή Διαβατήριο','ID Card or Passport'],
     ['ΑΦΜ','Tax / VAT Number'],
     ['Ψηφιακή φωτογραφία τύπου ταυτότητας (με λευκό φόντο)','Digital passport-style photo (white background)'],
     ['Στοιχεία τιμολογίου για επιχειρήσεις και εταιρείες','Invoice details for businesses and companies'],
   ], pair => '<li>' + tr(pair) + '</li>') + '</ul>'
   + '<strong>' + t('Στη δοκιμή χρησιμοποίησε μόνο πλασματικά στοιχεία.', 'Use sample details only in this demo.') + '</strong>')}
 <h3>${t('Στοιχεία ταυτότητας', 'Identity details')}</h3>
 <div class="fields">
 ${field('sex', 'Φύλο', 'Sex', [
   ['m', 'Άρρεν', 'Male'],
   ['f', 'Θήλυ', 'Female'],
 ])}
 ${field('first', 'Όνομα', 'First name', 'text', true, '', placeholder)}
 ${field('last', 'Επώνυμο', 'Last name', 'text', true, '', placeholder)}
 ${field('father', 'Όνομα πατρός', 'Father’s name', 'text', true, '', placeholder)}
 ${field('birth', 'Ημερομηνία γέννησης', 'Date of birth', 'date', true, 'min="1900-01-01" max="' + adultCutoff() + '"')}
 ${field('identity', 'Αρ. ταυτότητας ή διαβατηρίου', 'Identity or passport number', 'text', true, 'pattern="[^ ]+"', t('Χωρίς κενό', 'No spaces'))}
 ${field('tax', 'ΑΦΜ', 'Tax ID', 'text', true, afm, t('9 ψηφία', '9 digits'))}</div>
 <h3>${t('Κατοικία & επικοινωνία', 'Address and contact')}</h3><div class="fields">
 ${field('street', 'Διεύθυνση & αριθμός', 'Street and number')}${field('city', 'Πόλη', 'City')}${field('region', 'Νομός', 'Region')}
 ${field('zip', 'ΤΚ', 'Postal code', 'text', true, 'inputmode="numeric" pattern="[0-9]{5}"')}
 ${field('email', 'Email', 'Email', 'email')}${field('land', 'Σταθερό τηλέφωνο', 'Landline', 'tel', false, telpattern)}
 ${field('mobile', 'Κινητό τηλέφωνο', 'Mobile', 'tel', true, telpattern)}</div>`;
}
const education = [
  ['basic', 'Υποχρεωτική εκπαίδευση', 'Basic education'],
  ['school', 'Λύκειο', 'High school'],
  ['college', 'ΙΕΚ / ΣΑΕΚ', 'Vocational college'],
  ['university', 'ΑΕΙ / ΤΕΙ', 'University'],
  ['sports', 'ΣΕΦΑΑ / ΤΕΦΑΑ', 'Physical education'],
  ['post', 'Μεταπτυχιακό / Διδακτορικό', 'Postgraduate'],
  ['other', 'Άλλο', 'Other'],
];
const channels = [
  ['search', 'Αναζήτηση / Google', 'Search / Google'],
  ['social', 'Μέσα κοινωνικής δικτύωσης', 'Social media'],
  ['friend', 'Φίλος ή απόφοιτος', 'Friend or graduate'],
  ['ad', 'Διαφήμιση', 'Advertisement'],
  ['school', 'Σχολή ή εργασία', 'School or work'],
  ['other', 'Άλλο', 'Other'],
];
function applicationStep() {
  const c=sectionCopy('Registration');
  return `${btn('example', t('Συμπλήρωση με δοκιμαστικά στοιχεία', 'Fill in sample details'), 'line')}
 <h3>${t('Στοιχεία ΕΝΑΚ', 'Academy details')}</h3>
 ${field('level', 'Επίπεδο σπουδών', 'Education level', education)}
 <div class="fields">${field('degree', 'Τίτλος σπουδών', 'Degree or qualification')}<small>${c.degree}</small>
 ${en||draft.level!=='sports'?'':field('sport','Ειδικότητα ΣΕΦΑΑ (ΤΕΦΑΑ)','', 'text', draft.level === 'sports')+'<small>'+c.speciality+'</small>'}</div>
 <label>${t('Φωτογραφία ταυτότητας σε λευκό φόντο', 'ID photo on white background')} *<small>${c.photo} JPG, JPEG, PNG, HEIC.</small>
 <input type="file" id="photo" accept=".jpg,.jpeg,.png,.heic" ${photo ? '' : 'required'}></label>
 <label class="camera">${t('Λήψη φωτογραφίας','Take photo')}<input type="file" id="selfie" capture="user" accept="image/*"></label>
 <small>${t('Δοκιμαστική φωτογραφία για τον φάκελο. Η άδεια προβολής ζητείται χωριστά.', 'Use a sample ID photo. Promotional use requires a separate choice.')}</small>
 ${policyLinks(['student-privacy'],true)}
 ${photo ? '<div class="actions"><small>' + esc(photo.name) + '</small>' + btn('dropPhoto', t('Αφαίρεση', 'Remove'), 'line') + '</div>' : ''}
 <div class="fields">${field('facebook', 'Facebook', 'Facebook', 'text', false, '', '@username')}<small>${c.facebook}</small>${field('invoice', 'Επιθυμείτε τιμολόγιο;', 'Need an invoice?', yesno)}</div>
 ${draft.invoice === 'yes' ? `<h3>${t('Στοιχεία επιχείρησης', 'Company details')}</h3><div class="fields">${field('company', 'Επωνυμία', 'Company name')}${field('occupation', 'Επάγγελμα', 'Business activity')}${field('doy', 'ΔΟΥ', 'Tax office')}${field('address', 'Διεύθυνση επιχείρησης', 'Company address')}${field('vat', 'ΑΦΜ επιχείρησης', 'Business tax ID', 'text', true, afm)}${field('tel', 'Τηλέφωνο επιχείρησης', 'Company phone', 'tel', true, telpattern)}</div>` : ''}
 <h3>${t('Ενημερώσεις', 'Preferences')}</h3>
 ${field('news', 'Θέλετε να λαμβάνετε ενημερώσεις & προσφορές από την ΕΝΑΚ;', 'Newsletter and offers', yesno, false)}
 <small>${t('Η επιλογή είναι προαιρετική. Μπορείς να διαγραφείς από τον σύνδεσμο κάθε ενημερωτικού email.', 'Optional. You can unsubscribe from any newsletter email.')}</small>
 ${field('via', 'Πώς μάθατε για την ΕΝΑΚ;', 'How did you hear about us?', channels)}
 ${field('code', 'Εκπτωτικός κωδικός', 'Discount code', 'text', false)}<small>${c.code}</small><small>${t('Στη δοκιμή ο κωδικός καταγράφεται μόνο στην προεπισκόπηση.', 'In the demo the code only appears in your review.')}</small>
 ${field('comments', 'Σχόλια', 'Comments', 'textarea', false)}<small>${c.comments}</small>
 <small>${t('Μη γράψεις στοιχεία υγείας ή ιατρικό ιστορικό στα σχόλια.', 'Do not enter health information in comments.')}</small>
 ${fold(t('Δήλωση συμμετοχής', 'Participation statement'), t('Η αίτηση αφορά ενήλικους. Η δήλωση καλύπτει την ακρίβεια των στοιχείων, την τήρηση του κανονισμού, την κολυμβητική ικανότητα, τη φυσική κατάσταση και την ενημέρωση για τους κινδύνους. Πρόκειται για περίληψη δοκιμής.', 'This adult application covers accuracy, school rules, swimming ability, fitness and awareness of risk. This is a demo summary.') + '<br>' + ext(t('https://enak.gr/registration/', 'https://enak.gr/student-registration/?lang=en'), t('Φόρμα εγγραφής ΕΝΑΚ', 'ENAK registration form')))}
 ${tick('fit', t('Δηλώνω υπεύθυνα ότι τα στοιχεία που δηλώνω σε αυτή την αίτηση εγγραφής είναι αληθή. Πληρώ τις προϋποθέσεις συμμετοχής.', 'I confirm my information is true and I meet the participation conditions.')+
 (basket.some(({k})=>has(k,'beach')||has(k,'pool'))?t(' Για τα προγράμματα ναυαγοσωστικής δηλώνω ότι είμαι σε θέση να κολυμπήσω.',' For lifeguard programmes I confirm that I am able to swim.') : ''))}
 ${tick('media', t('Προαιρετικά, επιτρέπω τη χρήση εικόνας από το μάθημα στην ιστοσελίδα της ΕΝΑΚ.', 'Optional permission to feature class photos or videos on the ENAK website.'), false)}
 ${policyLinks(['media-consent'],true)}
 ${tick('terms', t('Διάβασα και αποδέχομαι τους όρους φοίτησης και την πολιτική αλλαγών του τμήματος.', 'I accept the enrolment terms and the course change policy.'))}
 ${policyLinks(['training-terms','refunds','payment','student-privacy'],true)}`;
}
function sample() {
  if (step === 1)
    Object.assign(draft, {
      sex: 'f',
      first: 'ΔΕΙΓΜΑ',
      last: 'ΔΟΚΙΜΗΣ',
      father: 'ΔΟΚΙΜΗ',
      birth: '1999-02-01',
      identity: 'DEMO000',
      street: 'ΔΟΚΙΜΗΣ 1',
      region: 'ΑΤΤΙΚΗ',
      city: 'ΚΑΛΛΙΘΕΑ',
      tax: '000000000',
      zip: '17672',
      mobile: '0000000000',
      email: 'demo@example.invalid',
    });
  else {
    Object.assign(draft, { level: 'school', degree: 'ΔΕΙΓΜΑ', via: 'search', invoice: 'no' });
    photo = { name: t('Δείγμα φωτογραφίας', 'Sample photo') };
  }
  checkout(step);
}
function rows(data) {
  return (
    '<dl>' +
    join(
      data.filter((x) => x[1]),
      ([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>',
    ) +
    '</dl>'
  );
}
function detailsView() {
  const d = draft,
    choice = (list, v) => list.find((x) => x[0] === v)?.[en ? 2 : 1],
    yn = (k) => (d[k] ? t('Ναι', 'Yes') : t('Όχι', 'No'));
  return rows([
    [t('Ονοματεπώνυμο', 'Full name'), d.first + ' ' + d.last],
    [t('Πατρώνυμο', 'Father'), d.father],
    [t('Φύλο', 'Sex'), d.sex === 'm' ? t('Άρρεν', 'Male') : t('Θήλυ', 'Female')],
    [t('Γέννηση', 'Birth'), d.birth],
    [t('Ταυτότητα', 'ID'), d.identity],
    [t('ΑΦΜ', 'Tax ID'), d.tax],
    [t('Κατοικία', 'Home'), [d.street, d.city, d.region, d.zip].join(', ')],
    ['Email', d.email],
    [t('Τηλέφωνα', 'Phones'), [d.mobile, d.land].filter(Boolean).join(' · ')],
    [t('Σπουδές', 'Education'), [choice(education, d.level), d.degree, d.sport].filter(Boolean).join(' · ')],
    [t('Φωτογραφία', 'Photograph'), photo?.name],
    ['Facebook', d.facebook],
    [t('Τιμολόγιο', 'Invoice'), choice(yesno, d.invoice)],
    ...(d.invoice === 'yes'
      ? [[t('Επιχείρηση', 'Company'), [d.company, d.occupation, d.doy, d.address, d.vat, d.tel].join(', ')]]
      : []),
    ['Newsletter', choice(yesno, d.news)],
    [t('Πηγή', 'Referral'), choice(channels, d.via)],
    [t('Κωδικός', 'Coupon'), d.code],
    [t('Σχόλια', 'Comments'), d.comments],
    [t('Δήλωση', 'Participation'), yn('fit')],
    [t('Όροι', 'Terms'), yn('terms')],
    [t('Χρήση εικόνας', 'Photo consent'), yn('media')],
  ]);
}
function reviewStep() {
  return `<h3>${t('Η επιλογή σου', 'Your selection')}</h3>${join(basket, (it, i) => basketItem(it, i, false))}${btn('step:0', t('Αλλαγή προγράμματος', 'Change course'), 'line')}
 <h3>${t('Η αίτησή σου', 'Your application')}</h3>${detailsView()}
 <div class="actions">${btn('step:1', t('Αλλαγή στοιχείων', 'Edit details'), 'line')}${btn('step:2', t('Αλλαγή αίτησης', 'Edit application'), 'line')}</div>
 ${policyLinks(['payment','refunds','withdrawal'],true)}
 ${tick('confirm', t('Επιβεβαιώνω την αίτηση και το ποσό για την εικονική αγορά.', 'I confirm the application and total for this simulation.'))}`;
}
function checkout(n) {
  step = n;
  quickOrder = null;
  const phasesList = phases(),
    empty = !basket.length;
  const next =
    n === 3 ? t('Πληρωμή ', 'Pay ') + money(total()) + t(' με Nexi', ' via Nexi') : t('Συνέχεια', 'Continue');
  show(
    `${bar(t('Η λίστα μου', 'My list') + ' (' + basket.length + ')')}<div class="steps">${join(phasesList, (name, i) => '<span class="' + (i <= n ? 'done' : '') + '">' + name + '</span>')}</div>
 <form id="enrol" autocomplete="off"><div class="sheetbody">${warning()}${[listStep, studentStep, applicationStep, reviewStep][n]()}</div>
 ${empty ? '' : `<div class="sheetfoot"><div class="sum">${t('Πληρώνεις σήμερα · Demo', 'Due today · Demo')}<strong>${money(total())}</strong></div><div class="actions">${n ? btn('step:' + (n - 1), icon('back') + t('Πίσω', 'Back'), 'back') : btn('close', t('Κλείσιμο', 'Close'), 'back')}<button class="btn" ${clashes() ? 'disabled' : ''}>${next}${icon('right')}</button></div></div>`}</form>`,
    'sheet checkout',
  );
}
function updateItem(change, value) {
  const [key, i] = change.split(':'),
    it = basket[+i];
  it[key] = key === 'n' ? +value : value;
  draft.confirm = false;
  if (!has(it.k, 'pool')) it.discount = '';
  checkout(0);
}
function paymentView(order = null, state = 'ready') {
  quickOrder = order;
  step = 4;
  const amount = order?.amount ?? total(),
    name = order?.name ?? basket.map((it) => offerName(it.k)).join(' · ');
  show(
    bar(t('Εικονική πληρωμή', 'Simulated payment')) +
      `<div class="sheetbody">${warning()}${policyLinks(order ? (order.name === L('quote') ? ['quote-terms'] : ['books-terms','delivery','withdrawal']) : ['payment','refunds'],true)}<p class="over">Nexi · DEMO</p><h2>${money(amount)}</h2><p>${esc(name)}</p>
 ${
   state === 'pending'
     ? '<p role="status">' + t('Ελέγχουμε την πληρωμή σου…', 'Checking payment…') + '</p>'
     : state !== 'ready'
       ? `<h3>${state === 'fail' ? t('Η πληρωμή απέτυχε', 'Payment failed') : t('Η πληρωμή ακυρώθηκε', 'Payment cancelled')}</h3><p>${t('Δεν έγινε χρέωση.', 'No charge was made.')}</p>${btn('retry', t('Νέα προσπάθεια', 'Try again'), 'btn')}`
       : `<div class="actions">${btn('pay', t('Ολοκλήρωση δοκιμής', 'Complete simulation'), 'btn')}${btn('cancel', t('Ακύρωση', 'Cancel'), 'line')}</div>${btn('fail', t('Προσομοίωση αποτυχίας', 'Simulate failure'), 'line')}`
 }
 ${!order && state !== 'pending' ? '<p>' + btn('step:3', t('Επιστροφή στην αίτηση', 'Back to application'), 'line') + '</p>' : ''}</div>`,
    'sheet checkout',
  );
}
function simulate() {
  const key = ++attempt;
  paymentView(quickOrder, 'pending');
  setTimeout(() => {
    if (key !== attempt || !panel.open || step !== 4) return;
    if (quickOrder) {
      show(
        bar(t('Η δοκιμή ολοκληρώθηκε', 'Simulation complete')) +
          '<div class="sheetbody"><h3>' +
          esc(quickOrder.name) +
          '</h3>' +
          money(quickOrder.amount) +
          warning() +
          btn('close', t('Κλείσιμο', 'Close'), 'btn') +
          '</div>',
      );
      return;
    }
    receipt = {
      code: 'DEMO-' + String(Date.now()).slice(-6),
      items: basket,
      amount: total(),
      details: detailsView(),
    };
    if (!hosted) startStudent();
    basket = [];
    draft = {};
    photo = null;
    updateBadge();
    step = 5;
    show(
      bar(t('Ολοκλήρωση', 'Complete')) +
        '<div class="sheetbody"><div class="seal">' +
        icon('tick') +
        '</div><h2>' +
        t('Η δοκιμή ολοκληρώθηκε.', 'Simulation complete.') +
        '</h2>' +
        confirmation() +
        '</div>',
      'sheet checkout',
    );
  }, 850);
}
function confirmation(inAccount = false) {
  if (!receipt)
    return (
      '<p>' +
      t('Δεν υπάρχει δοκιμαστική αγορά σε αυτή την καρτέλα.', 'No demo purchase in this tab.') +
      '</p>' +
      btn('cart', L('registration'), 'btn')
    );
  return `${inAccount || hosted ? '' : '<div class="enrol-login"><strong>' + t('Κωδικός μαθητή', 'Student code') + ' · ' + esc(receipt.code) + '</strong><p>' + t('Συνδέσου με το email εγγραφής. Η γραμματεία θα ενεργοποιήσει το υλικό σου ανά τμήμα.', 'Sign in using your enrolment email. The office activates your materials for each course.') + '</p>' + link('login', L('login') + icon('right'), 'btn') + '</div>'}<p>${receipt.code} · ${money(receipt.amount)}</p>${warning()}${join(receipt.items, (it) => '<h3>' + offerName(it.k) + '</h3><p>' + itemDates(it) + '</p>')}
 <h3>${t('Υλικό εγγραφής', 'Enrolment documents')}</h3><p>${t('Προεπισκόπηση των εγγράφων που θα λαμβάνουν η γραμματεία και ο μαθητής. Επίλεξε «Αποθήκευση ως PDF» στην εκτύπωση.', 'Preview the documents for the office and student. Select Save as PDF when printing.')}</p>
 <div class="actions">${btn('print:form', t('Αίτηση PDF', 'Application PDF'), 'line')}${btn('print:plan', t('Πρόγραμμα PDF', 'Timetable PDF'), 'line')}${btn('calendar', t('Ημερολόγιο', 'Calendar'), 'line')}</div>
 <div class="actions">${more('documents')}${more('eclass')}${officeMap()}</div>${btn('forget', t('Διαγραφή δοκιμαστικής αίτησης', 'Clear demo application'), 'line')}`;
}
function printDoc(type) {
  if (!receipt) return;
  $('#paper').innerHTML =
    eye(title()) +
    '<h2>' +
    t('Δείγμα · ', 'Demo · ') +
    (type === 'form' ? t('Αίτηση', 'Application') : t('Πρόγραμμα', 'Schedule')) +
    '</h2><p>' +
    receipt.code +
    ' · ' +
    money(receipt.amount) +
    '</p>' +
    join(
      receipt.items,
      (it) => '<h3>' + offerName(it.k) + '</h3><p>' + itemDates(it) + '</p>' + fees(it.k, it.discount),
    ) +
    (type === 'form'
      ? receipt.details
      : '<p>' +
        officeAddress() +
        ' · ' +
        phone +
        ' · ' +
        email +
        '</p><p>' +
        t(
          'Επιβεβαίωσε χώρους και ώρες με τη γραμματεία.',
          'Confirm venues and times with the office.',
        ) +
        '</p>') +
    warning();
  window.print();
}
function calendar() {
  let data = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ENAK//Demo//EL\r\n';
  for (const it of receipt.items)
    for (const id of offers[it.k].slice(2)) {
      const dt = courseDate(it,id).replaceAll('-','');
      if (!dt) continue;
      data +=
        'BEGIN:VEVENT\r\nUID:' +
        id +
        receipt.code +
        '@demo.invalid\r\nDTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g,'') + '\r\nDTSTART;VALUE=DATE:' +
        dt +
        '\r\nSUMMARY:DEMO ' +
        L(id) +
        '\r\nEND:VEVENT\r\n';
    }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data + 'END:VCALENDAR\r\n'], { type: 'text/calendar' }));
  a.download = 'ENAK-Demo.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
