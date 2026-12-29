const offerName = (k) => tr(offers[k][0]);
const has = (k, id) => offers[k].slice(2).includes(id);
function price(k, discount = false) {
  return needsQuote(k) ? null : offers[k][1] + (has(k,'pool') ? tuition.exam - (discount ? tuition.discount : 0) : 0);
}
const coursePrice = id => displayPrice(schools[id].options[0]);
const bookingRoute = (id,k) => k==='coastBoat' ? 'beach' : id;
const buy = (id, k = schools[id].options[0], s = 0, txt = t('Αγορά Τώρα', 'Buy now')) =>
  btn('buy:' + id + ':' + k + ':' + s, (starts(bookingRoute(id,k)).length ? actionLabel(k,txt) : L('interest')) + icon('right'), 'btn');
function homeView() {
  const c=sectionCopy('Home');
  const headline = tr(heroCues[0][1]);
  return `<section class="hero">
 <video class="background" poster="${heroMedia}enak-hero.jpg" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video>
 <div class="hero-copy">${eye(title())}<div class="hero-cue" aria-hidden="true">${headline}</div>
 <div class="actions">${btn('scroll:dates', t('Δες τα τμήματα', 'View classes') + icon('down'), 'btn')}${play(18)}</div></div>
 <div class="hero-controls"><span class="signature">${mark()}　 /　 ${t('ΑΠΟ ΤΟ', 'SINCE')} 1996</span>
 <button class="round hero-toggle" type="button" hidden>
   <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
     <path class="pause-icon" d="M6 4h4v16H6zM14 4h4v16h-4z"/>
     <path class="play-icon" d="M7 3v18l14-9z"/>
   </svg>
 </button></div></section>
 <section class="wrap home-lead">${eye(c.eyebrow)}<h1>${c.title}</h1><p>${c.intro}</p>${heroOptions()}</section>
 ${homeFinder()}
 <div class="wrap">
 <section class="split choose" id="training"><div>${head(L('schools'), t('Πού θέλεις να εκπαιδευτείς;', 'Where will you train?'))}
 <div class="pickers">${join(schoolIds.slice(0, 4), (id, i) => btn('pick:' + id, '<small>0' + (i + 1) + '</small>' + shortName(id) + icon('right'), 'pick', 'aria-pressed="' + (selected === id) + '"'))}</div>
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
 ${cover(L('explore'), 'ENAK Rescue Team', 45, '', '<div class="actions">' + link('rescue', t('Εθελοντική δράση', 'Volunteer work'), 'btn') + more('coverage', t('Χρειάζομαι κάλυψη', 'I need lifeguard services')) + '</div>', 'h2')}
 ${homeServices()}
 ${homeTrust()}
 <section class="wrap space home-stories">${head(mark(), t('Ιστορίες της σχολής', 'Academy stories'))}${newsGrid([0],editionCards())}<div class="actions">${more('news')}${more('career')}${more('eclass')}${more('books')}</div></section>
 <section class="wrap split space faq">${head(L('office'), L('faq'))}<div>${faqs(3)}${more('faq')}</div></section>`;
}
function selection(id) {
  const s = schools[id];
  const target=id==='boat'?boatSchool:(text,cls)=>link(id,text,cls);
  const c=sectionCopy('Home');
  return `${target(img(s.img,L(id),'',true),'pickphoto')}<div class="pickinfo"><div><strong>${tr(s.duration)}</strong>
  <small>${startLabel(id)} · ${coursePrice(id)}</small></div>${target(id==='boat'?t('Δες το πρόγραμμα','View program'):t('Δες τη σχολή','Explore course')+icon('right'),'btn')}</div>
  <p>${id==='beach'?sectionCopy('Beach').quick:c[id+'Card']||''}</p>`;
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
    if(id==='boat')return `<article>${boatSchool(img(s.img,L(id)),'frame')}<h3>${boatSchool(L(id),'')}</h3>
    <p>${sectionCopy('Home').boatCard}</p>${boatSchool(t('Πρόγραμμα','Details'))}</article>`;
    return `<article>${link(id, img(s.img, L(id), '', ids.indexOf(id) < 2), 'frame')}<h3>${link(id, L(id))}</h3><p>${tr(s.duration)} · ${startLabel(id)} · ${coursePrice(id)}</p><div class="actions">${more(id, t('Πρόγραμμα', 'Details'))}${buy(id)}</div></article>`;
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
    .flatMap(id => (starts(id).length ? starts(id) : ['']).map((date,n) => ({id,n,date,s:schools[id]})))
    .filter(({id,n}) => (filter==='all'||filter===id) && (!compact||filter!=='all'||n===0))
    .sort((a,b) => (a.date||'z').localeCompare(b.date||'z'));
  return join(rows, ({id,n,s}) =>
    `<article class="date"><div><strong>${startLabel(id,n)}</strong></div><div>${navTarget(id)}<small>${tr(s.place)} · ${tr(s.duration)}</small>${programNote(id)}</div>
    <small>${id==='boat'?boatSchool(t('Πρόγραμμα','Details')):more(id,t('Πρόγραμμα','Details'))}</small><strong>${coursePrice(id)}</strong>${id==='boat'?primary('interest/boat',L('interest')):buy(id,s.options[0],n,t('Κλείσε θέση','Book a place'))}</article>`);
}
function classPage() {
  return (
    pageTitle(L('classes'), mark()) +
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
    `<section class="wrap pad">${note()}${schoolCards()}${rowLinks(['finder','compare','costs','classes','checklist','documents','exams'])}</section>`
  );
}
function comparePage() {
  return (
    pageTitle(L('compare'), L('schools')) +
    `<section class="wrap pad">${note()}${pageGuide('compare')}<div class="split">${join(['beach', 'pool'], (id) => {
      const s = schools[id];
      return `<div>${img(s.img)}<h2>${shortName(id)}</h2><p>${introText(id,tr(s.intro))}</p><p>${tr(s.award)}</p><b>${tr(s.duration)} · ${coursePrice(id)}</b><div class="actions">${more(id)}${buy(id)}</div></div>`;
    })}</div></section>` + compareGrid()
  );
}
function options(ids, k, fn = offerName) {
  return join(ids, (id) => `<option value="${id}" ${k === id ? 'selected' : ''}>${fn(id)}</option>`);
}
function offerOptions(id,k,cart=false) {
  const keys=schools[id].options.filter(key=>!cart || (!officeOnly(key)&&key!=='coastBoat'));
  return options(keys,k,key=>offerName(key)+' · '+displayPrice(key));
}
function slotOptions(id,n) {
  return options(starts(id).length ? starts(id).map((_,i)=>i) : [0],n,i=>startLabel(id,i));
}
function fees(k, discount = false) {
  if (needsQuote(k)) return '';
  const pool = has(k, 'pool');
  return `<div class="fees">
 ${join(offers[k].slice(2), (id) => {
   let base = offers[k][1];
   if (offers[k].length > 3) base = offers[schools[id].options[0]][1];
   return `<div><span>${t('Δίδακτρα', 'Tuition')} · ${shortName(id)}</span><span>${money(base)}</span></div>`;
 })}
 ${pool && discount ? '<div class="red"><span>' + t('Έκπτωση πισίνας ', 'Pool tuition discount ')+tuition.percent+'%' + '</span><span>−' + money(tuition.discount) + '</span></div>' : ''}
 ${pool ? '<div><span>' + t('Εξέταστρα πισίνας', 'Pool exam fee') + '</span><span>' + money(tuition.exam) + '</span></div>' : ''}
 </div>`;
}
function feeNotes(k) {
  return `<small>${has(k, 'beach') ? t('Κρατικά τέλη εκτός συνόλου. ', 'Government charges excluded. ') : ''}${has(k, 'boat') ? t('Το ταχύπλοο αφορά συνεργαζόμενη σχολή. ', 'Powerboat training is provided by a partner. ') : ''}</small>`;
}
function booking(id) {
  const k=selectedOffer;
  const title=officeOnly(k)||!starts(bookingRoute(id,k)).length ? L('interest') : t('Κλείσε θέση','Reserve a place');
  return `<h3>${title}</h3>${note()}
 <label>${t('Πρόγραμμα', 'Programme')}<select id="offer">${offerOptions(id, k)}</select></label>
 <label>${t('Έναρξη', 'Start date')}<select id="slot">${slotOptions(bookingRoute(id,k), slot)}</select></label>
 ${amountTable(k)}${buy(id, k, slot)}`;
}
function bottomBuy(id) {
  const k=selectedOffer;
  const label=k==='coastBoat'?t('Μόνο Ακτή','Beach only'):t('Κόστος','Cost');
  return `<span><small>${label}</small>${displayPrice(k==='coastBoat'?'coast':k)}</span>${buy(id, selectedOffer, slot)}`;
}
function schoolPage(id) {
  const s = schools[id];
  const c=courseCopy(id)?sectionCopy(courseCopy(id)):null;
  selectedOffer = s.options[0];
  slot = 0;
  const docs = id === 'beach' ? 'shoreDocs' : id === 'pool' ? 'poolDocs' : 'documents',
    test = { beach: 'testBeach', pool: 'testPool', boat: 'testBoat' }[id];
  return `<div class="school-top school-${id}">${cover(c?.eyebrow||L('schools'), c?.title||L(id), s.img, c?seasonIntro(id,c):introText(id,tr(s.intro)), `<div class="actions">${buy(id)}${play(s.film, t('Δες το βίντεο', 'Watch video'))}</div>`)}
 <div class="facts wrap">${join(
   [
     [t('Διάρκεια', 'Duration'), c?.duration||tr(s.duration)],
     [t('Τόπος', 'Location'), c?.where||tr(s.place)],
     [t('Έναρξη', 'Start date'), nextDate(id)],
     [t('Κόστος', 'Cost'), coursePrice(id)],
   ],
   ([k, v]) => '<div><small>' + k + '</small><strong>' + v + '</strong></div>',
 )}</div></div>
 ${c?courseFacts(id):''}
 ${pricesView(id)}
 <div class="wrap split study"><div>${head(t('Το πρόγραμμα', 'Course outline'), t('Τι θα μάθεις', 'What you’ll learn'), tr(s.lesson))}
 ${img(s.more, L(id), 'practice')}<h3>${t('Τι αποκτάς', 'Outcome')}</h3><p>${tr(s.award)}</p>
 ${id === 'boat' ? ext('https://sxolitaxiploon.gr/diploma-taxiploo-skafos/', t('Συνεργαζόμενη σχολή ταχυπλόου', 'Partner powerboat school')) : ''}
 ${id === 'aid' ? more('business') : ''}
 ${id === 'pool' ? '<p>' + discountCopy() + '</p>' : ''}
 ${fold(t('Πρακτική & ώρες', 'Practice & schedule'), tr(s.place) + ' · ' + tr(s.duration) + '<p>' + t('Η γραμματεία επιβεβαιώνει το τελικό ωράριο.', 'The office confirms the final timetable.') + '</p>' + more('classes'))}
 ${fold(L('documents'), t('Συμπλήρωσε την αίτηση και έλεγξε με τη γραμματεία ποια έγγραφα χρειάζονται πριν από την πρώτη συνάντηση.', 'Complete the form and check what you need before your first meeting.') + '<br>' + more(docs))}
 ${test ? fold(L('exams'), more(test) + '<br>' + more('renew')) : ''}
 ${fold(t('Πώς επιλέγω τμήμα;', 'How do I choose a class?'), t('Διάλεξε πρόγραμμα και διαθέσιμη έναρξη. Για τμήμα κατόπιν συνεννόησης επικοινώνησε με τη γραμματεία.', 'Choose a programme and an available date. For courses by arrangement, contact the office.'))}
 ${courseMaterial(id)}
 ${additions(id)}
 ${pageGuide(id)}
 ${policyLinks(['training-terms','student-privacy','payment','refunds'])}
 <div class="team-mini"><h3>${t('Γνώρισε την ομάδα', 'Meet the team')}</h3>${teamGrid(s.people)}${more('team')}</div>${courseEnding(id)}</div>
 <aside class="booking" id="booking">${booking(id)}</aside></div>
 <div class="fixedbuy">${bottomBuy(id)}</div>
 <section class="wrap pad">${head(L('schools'), t('Άλλα προγράμματα', 'More courses'))}${schoolCards(schoolIds.filter((k) => k !== id).slice(0, 2))}</section>`;
}
