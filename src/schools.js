const offerName = (k) => tr(offers[k][0]);
const has = (k, id) => offers[k].slice(2).includes(id);
function price(k, discount = false) {
  return offers[k][1] + (has(k, 'pool') ? 5000 - (discount ? 10800 : 0) : 0);
}
const coursePrice = (id) => money(price(schools[id].options[0]));
const buy = (id, k = schools[id].options[0], s = 0, txt = t('Αγορά Τώρα', 'Buy now')) =>
  btn('buy:' + id + ':' + k + ':' + s, txt + icon('right'), 'btn');
function homeView() {
  const headline = tr(heroCues[0][1]);
  return `<section class="hero">
 <video class="background" poster="${heroMedia}enak-hero.jpg" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video>
 <div class="hero-copy">${eye(title())}<h1 aria-label="${headline.replace('<br>', ' ')}">${headline}</h1>
 <div class="actions">${btn('scroll:dates', t('Δες τα τμήματα', 'View classes') + icon('down'), 'btn')}${play(18)}</div></div>
 <div class="hero-controls"><span class="signature">${mark()}　 /　 ${t('ΑΠΟ ΤΟ', 'SINCE')} 1996</span>
 <button class="round hero-toggle" type="button" hidden>
   <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
     <path class="pause-icon" d="M6 4h4v16H6zM14 4h4v16h-4z"/>
     <path class="play-icon" d="M7 3v18l14-9z"/>
   </svg>
 </button></div></section>
 <div class="wrap">
 <section class="split choose"><div>${head(L('schools'), t('Πού θέλεις να εκπαιδευτείς;', 'Where will you train?'))}
 <div class="pickers">${join(schoolIds.slice(0, 3), (id, i) => btn('pick:' + id, '<small>0' + (i + 1) + '</small>' + shortName(id) + icon('right'), 'pick', 'aria-pressed="' + (selected === id) + '"'))}</div>
 <div class="actions">${more('schools', t('Όλες οι σχολές', 'All courses'))}${more('compare')}</div></div>
 <div id="picked">${selection(selected)}</div></section>
 <section class="space" id="dates">${head(mark(), t('Επόμενα τμήματα', 'Upcoming classes'))}${schedule(true)}</section></div>
 ${waterScene()}
 <section class="wrap split space gear" id="equipment"><div>${head(t('Εξοπλισμός', 'Equipment'), t('Σωστικός σωλήνας', 'Rescue tube'), t('Στην πρώτη σου άσκηση στην ακτή μαθαίνεις πώς συνεργάζεσαι με την ομάδα σου μέσα στο κύμα και πώς χρησιμοποιείς τον σωστικό εξοπλισμό.', 'In your first beach drill, learn to work with your team in the surf and get to know the rescue equipment.'))}${more('beach')}</div>
 <figure><canvas id="tube" width="1000" height="500" aria-hidden="true"></canvas><svg viewBox="0 0 1000 500" aria-label="Rescue tube"><defs><linearGradient id="foam" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#b40f20"/><stop offset=".24" stop-color="#f33c40"/><stop offset=".67" stop-color="#ce1725"/><stop offset="1" stop-color="#750d16"/></linearGradient></defs>
<g transform="rotate(8 500 250)"><path d="M92 250C140 455 370 267 565 371S822 360 906 252" fill="none" stroke="#a30e21" stroke-width="18"/>
<path d="M115 183 Q485 85 880 183 C949 204 933 303 867 292 Q500 202 142 293 C68 311 44 204 115 183" fill="url(#foam)"/>
<path d="M105 266Q480 165 889 269" stroke="#f66162" stroke-width="3" stroke-dasharray="6 5" fill="none"/></g></svg></figure></section>
 ${instructorStrip()}
 ${cover(L('explore'), 'ENAK Rescue Team', 45, '', '<div class="actions">' + link('rescue', t('Εθελοντική δράση', 'Volunteer work'), 'btn') + more('coverage', t('Χρειάζομαι κάλυψη', 'I need lifeguard services')) + '</div>')}
 <section class="wrap space home-stories">${head(mark(), t('Ιστορίες της σχολής', 'Academy stories'))}${newsGrid([0, 1, 2])}<div class="actions">${more('news')}${more('career')}${more('eclass')}${more('books')}</div></section>
 <section class="wrap split space faq">${head(L('office'), L('faq'))}<div>${faqs(3)}${more('faq')}</div></section>`;
}
function selection(id) {
  const s = schools[id];
  return `${link(id, img(s.img, L(id), '', true), 'pickphoto')}<div class="pickinfo"><div><strong>${tr(s.duration)}</strong><small>${dateText(s.day)} · ${coursePrice(id)}</small></div>${link(id, t('Δες τη σχολή', 'Explore course') + icon('right'), 'btn')}</div>${note()}`;
}
function choose(id) {
  if (id === selected) return;
  selected = id;
  $$('.pick').forEach((b) => b.setAttribute('aria-pressed', b.dataset.act === 'pick:' + id));
  $('#picked').innerHTML = selection(id);
}
function schoolCards(ids = schoolIds) {
  return `<div class="cards schools">${join(ids, (id) => {
    const s = schools[id];
    return `<article>${link(id, img(s.img, L(id), '', ids.indexOf(id) < 2), 'frame')}<h3>${link(id, L(id))}</h3><p>${tr(s.duration)} · ${dateText(s.day, true)} · ${coursePrice(id)}</p><div class="actions">${more(id, t('Πρόγραμμα', 'Details'))}${buy(id)}</div></article>`;
  })}</div>`;
}
function chips(ids, text = L, act = 'filter') {
  return `<div class="chips">${join(ids, (id) => btn(act + ':' + id, id === 'all' ? t('Όλα', 'All') : text(id), 'chip', 'aria-pressed="' + (String(filter) === String(id)) + '"'))}</div>`;
}
function schedule(compact = false) {
  return `<div class="schedule">${note()}${chips(['all', ...schoolIds], shortName)}<div id="filtered">${dates(compact)}</div>${compact ? more('classes', t('Πλήρες πρόγραμμα', 'Full schedule')) : ''}</div>`;
}
function dates(compact) {
  const rows = schoolIds
    .flatMap((id) => [0, 1, 2].map((n) => ({ id, n, s: schools[id] })))
    .filter(({ id, n }) => (filter === 'all' || filter === id) && (!compact || filter !== 'all' || n === 0))
    .sort((a, b) => a.s.day + 7 * a.n - b.s.day - 7 * b.n);
  return join(
    rows,
    ({ id, n, s }) =>
      `<article class="date"><div><strong>${dateText(s.day + 7 * n, true)}</strong><small>${s.time} · ${t('ώρα Ελλάδας', 'Athens time')}</small></div><div>${link(id, L(id))}<small>${tr(s.place)} · ${tr(s.duration)}</small></div><small>${[6, 9, 12][n]} ${t('θέσεις', 'seats')}</small><strong>${coursePrice(id)}</strong>${buy(id, s.options[0], n, t('Κλείσε θέση', 'Book a place'))}</article>`,
  );
}
function classPage() {
  return (
    pageTitle(L('classes'), t('Ιανουάριος 2027', 'January 2027')) +
    `<div class="wrap pad">${schedule()}${more('compare')}</div>`
  );
}
function schoolsPage() {
  return (
    pageTitle(
      L('schools'),
      mark(),
      t(
        'Διάλεξε πού θα κάνεις την πρακτική σου και δες τι περιλαμβάνει κάθε πτυχίο.',
        'Choose your training environment and explore the qualifications.',
      ),
    ) +
    `<section class="wrap pad">${note()}${schoolCards()}${rowLinks(['compare', 'classes', 'documents', 'exams'])}</section>`
  );
}
function comparePage() {
  return (
    pageTitle(L('compare'), L('schools')) +
    `<section class="wrap pad">${note()}${pageGuide('compare')}<div class="split">${join(['beach', 'pool'], (id) => {
      const s = schools[id];
      return `<div>${img(s.img)}<h2>${shortName(id)}</h2><p>${introText(id,tr(s.intro))}</p><p>${tr(s.award)}</p><b>${tr(s.duration)} · ${coursePrice(id)}</b><div class="actions">${more(id)}${buy(id)}</div></div>`;
    })}</div></section>`
  );
}
function options(ids, k, fn = offerName) {
  return join(ids, (id) => `<option value="${id}" ${k === id ? 'selected' : ''}>${fn(id)}</option>`);
}
function offerOptions(id, k) {
  return options(schools[id].options, k, (key) => offerName(key) + ' · ' + money(price(key)));
}
function slotOptions(id, n) {
  const s = schools[id];
  return options([0, 1, 2], n, (a) => dateText(s.day + 7 * a) + ' · ' + s.time);
}
function fees(k, discount = false) {
  const pool = has(k, 'pool');
  return `<div class="fees">
 ${join(offers[k].slice(2), (id) => {
   let base = offers[k][1];
   if (offers[k].length > 3) base = offers[schools[id].options[0]][1];
   return `<div><span>${t('Δίδακτρα', 'Tuition')} · ${shortName(id)}</span><span>${money(base)}</span></div>`;
 })}
 ${pool && discount ? '<div class="red"><span>' + t('Έκπτωση πισίνας 30%', 'Pool tuition discount 30%') + '</span><span>−' + money(10800) + '</span></div>' : ''}
 ${pool ? '<div><span>' + t('Εξέταστρα πισίνας', 'Pool exam fee') + '</span><span>' + money(5000) + '</span></div>' : ''}
 </div>`;
}
function feeNotes(k) {
  return `<small>${has(k, 'beach') ? t('Κρατικά τέλη εκτός συνόλου. ', 'Government charges excluded. ') : ''}${has(k, 'boat') ? t('Το ταχύπλοο αφορά συνεργαζόμενη σχολή. ', 'Powerboat training is provided by a partner. ') : ''}${has(k, 'swim') || k === 'children' ? t('Υποθετικό ποσό για τη δοκιμή. Η γραμματεία επιβεβαιώνει την τιμή.', 'Illustrative amount only. Contact the office for the fee.') : ''}</small>`;
}
function booking(id) {
  const s = schools[id],
    k = selectedOffer;
  return `<h3>${t('Κλείσε θέση', 'Reserve a place')}</h3>${note()}
 <label>${t('Πρόγραμμα', 'Programme')}<select id="offer">${offerOptions(id, k)}</select></label>
 <label>${t('Έναρξη', 'Start date')}<select id="slot">${slotOptions(id, slot)}</select></label>
 ${fees(k)}${feeNotes(k)}<div class="sum">${t('Σύνολο', 'Total')}<strong>${money(price(k))}</strong></div>${buy(id, k, slot)}`;
}
function bottomBuy(id) {
  return `<span><small>${t('Ενδεικτικά', 'Indicative')}</small>${money(price(selectedOffer))}</span>${buy(id, selectedOffer, slot)}`;
}
function schoolPage(id) {
  const s = schools[id];
  selectedOffer = s.options[0];
  slot = 0;
  const docs = id === 'beach' ? 'shoreDocs' : id === 'pool' ? 'poolDocs' : 'documents',
    test = { beach: 'testBeach', pool: 'testPool', boat: 'testBoat' }[id];
  return `<div class="school-top school-${id}">${cover(L('schools'), L(id), s.img, introText(id,tr(s.intro)), `<div class="actions">${buy(id)}${play(s.film, t('Δες το βίντεο', 'Watch video'))}</div>`)}
 <div class="facts wrap">${join(
   [
     [t('Διάρκεια', 'Duration'), tr(s.duration)],
     [t('Τόπος', 'Location'), tr(s.place)],
     [t('Ενδεικτική έναρξη', 'Sample start'), dateText(s.day)],
     [t('Ενδεικτικό κόστος', 'Indicative cost'), coursePrice(id)],
   ],
   ([k, v]) => '<div><small>' + k + '</small><strong>' + v + '</strong></div>',
 )}</div></div>
 <div class="wrap split study"><div>${head(t('Το πρόγραμμα', 'Course outline'), t('Τι θα μάθεις', 'What you’ll learn'), tr(s.lesson))}
 ${img(s.more, L(id), 'practice')}<h3>${t('Τι αποκτάς', 'Outcome')}</h3><p>${tr(s.award)}</p>
 ${id === 'boat' ? ext('https://sxolitaxiploon.gr/diploma-taxiploo-skafos/', t('Συνεργαζόμενη σχολή ταχυπλόου', 'Partner powerboat school')) : ''}
 ${id === 'aid' ? more('business') : ''}
 ${id === 'pool' ? '<p>' + t('Η δοκιμαστική έκπτωση 30% στα δίδακτρα αφορά φοιτητές, ανέργους, πολύτεκνους και ένστολους με δικαιολογητικό. Επίλεξέ την στη Λίστα.', 'Students, unemployed people, large families and uniformed personnel can select a 30% tuition discount in the list, subject to proof.') + '</p>' : ''}
 ${fold(t('Πρακτική & ώρες', 'Practice & schedule'), tr(s.place) + ' · ' + tr(s.duration) + '<p>' + t('Τα τμήματα του Ιανουαρίου είναι δείγματα. Η γραμματεία επιβεβαιώνει το τελικό ωράριο.', 'January intakes are examples. The office confirms the final timetable.') + '</p>' + more('classes'))}
 ${fold(L('documents'), t('Συμπλήρωσε την αίτηση και έλεγξε με τη γραμματεία ποια έγγραφα χρειάζονται πριν από την πρώτη συνάντηση.', 'Complete the form and check what you need before your first meeting.') + '<br>' + more(docs))}
 ${test ? fold(L('exams'), more(test) + '<br>' + more('renew')) : ''}
 ${fold(t('Πώς επιλέγω τμήμα;', 'How do I choose a class?'), t('Διάλεξε πρόγραμμα και ημερομηνία. Μπορείς να τα αλλάξεις και στη Λίστα πριν από την εικονική αγορά.', 'Choose a programme and starting date. You can edit both in your list before the demo purchase.'))}
 ${pageGuide(id)}
 ${policyLinks(['training-terms','student-privacy','payment','refunds'])}
 <div class="team-mini"><h3>${t('Γνώρισε την ομάδα', 'Meet the team')}</h3>${teamGrid(s.people)}${more('team')}</div></div>
 <aside class="booking" id="booking">${booking(id)}</aside></div>
 <div class="fixedbuy">${bottomBuy(id)}</div>
 <section class="wrap pad">${head(L('schools'), t('Άλλα προγράμματα', 'More courses'))}${schoolCards(schoolIds.filter((k) => k !== id).slice(0, 2))}</section>`;
}
