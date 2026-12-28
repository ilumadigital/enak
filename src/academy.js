// Public copy is plain text. The archive and the CMS never supply executable markup.
function chapterRows(key) {
  return Object.hasOwn(academy,key) ? academy[key][en?'en':'el'] || [] : [];
}
function applyChapter(d) {
  if (d.kind !== 'guide' || !Object.hasOwn(academy,d.target) || !['el','en'].includes(d.lang)) return;
  const target = academy[d.target][d.lang];
  try {
    const rows = JSON.parse(d.intro);
    if (!target || !Array.isArray(rows) || rows.length!==target.length ||
      rows.some(r=>!Array.isArray(r)||r.length!==2||r.some(v=>typeof v!=='string'||!v.trim()))) return;
    if (d.target==='calendar' && !validCalendar(rows)) return;
    academy[d.target][d.lang]=rows;
  } catch { /* Older hosts continue to use bundled copy. */ }
}
const chapters = (id, rows=chapterRows(id)) => rows.length
  ? '<div class="chapters">'+join(rows,([h,b])=>'<div><h3>'+esc(h)+'</h3><p>'+esc(b)+'</p></div>')+'</div>' : '';
const jumpList = ids => '<div class="academy-links">'+join(ids,k=>more(k))+'</div>';
const infoLinks = {
  beach:['pathway','costs','shoreDocs','jobsBeach','books'], pool:['compare','costs','poolDocs','jobsPool','books'],
  aid:['costs','business','books'], swim:['interest'], boat:['costs','testBoat','beach','books'],
  services:['projects','hotels','municipal','eventCover','raceCover','business'],
  coverage:['projects','hotels','municipal','eventCover','raceCover','hotelStaff'],
  hotels:['hotelStaff','projects','business'],municipal:['projects','facilities'],
  business:['aid','projects'],academy:['reviews','projects','facilities'],certificates:['projects'],
  facilities:['projects','classes'],career:['teach','hotelStaff'],renew:['renewal','checklist'],
  office:['helpDesk','finder','interest'],interest:['finder','costs','classes'],hotelStaff:['hotels','coverage'],documents:['checklist','renewal'],exams:['pathway','checklist'],
  compare:['pathway','finder','costs'], jobsBeach:['beach','renewal'],jobsPool:['pool','renewal'],
  contact:['interest','helpDesk'],eclass:['exams','books'],history:['projects','reviews'],
};
function additions(id) {
  return chapters(id)+(infoLinks[id]?jumpList(infoLinks[id]):'');
}
function academySearch(key) {
  const extra={world:'abroad',books:'bookOrders',renew:'edla'}[key];
  const values=[...chapterRows(key),...chapterRows(extra)];
  return values.flat().join(' ');
}
const reviewsLink = () => ext('https://search.google.com/local/reviews?placeid=ChIJXwplLVi8oRQRCx-iHEhGbPc&hl='+t('el','en'),t('Όλες οι κριτικές στο Google','All reviews on Google')+icon('right'));
function testimonials(short=false) {
  const [rating,count,date]=calendarFields().slice(11);
  return `<div class="review-meta"><strong>${esc(rating.replace('.',t(',','.')))} / 5</strong>
    <div>${esc(count)} ${t('αξιολογήσεις Google','Google reviews')}<br>
    <small>${t('Στοιχεία ΕΝΑΚ','ENAK snapshot')} · ${formatISO(date)}</small></div></div>
    <div class="review-grid">${join(chapterRows('reviews').slice(0,short?2:undefined),([course,quote])=>
      '<figure><blockquote>'+esc(quote)+'</blockquote><figcaption>Google · '+esc(course)+'</figcaption></figure>')}</div>
    <div class="academy-links">${short?more('reviews'):reviewsLink()}${more('evaluation')}</div>`;
}
function homeFinder() {
  const [h,b]=chapterRows('home')[0];
  return `<section class="wrap academy-home"><div class="academy-invite"><div>${eye(t('3 ερωτήσεις','3 questions'))}<h2>${esc(h)}</h2>
  <p>${esc(b)}</p></div><div>${link('finder',L('finder')+icon('right'),'btn')}${more('interest')}</div></div>
  <div class="academy-stats">${join([
    ['1996',t('Ίδρυση της ΕΝΑΚ','ENAK founded'),'history'],
    ['11.500+',t('Απόφοιτοι','Graduates'),'career'],['4',t('Πιστοποιήσεις ISO','ISO certifications'),'certificates'],
    ['46 + 5',t('Σκάφη και Jet Ski','Boats and jet skis'),'facilities']
  ],([value,title,id])=>link(id,'<b>'+(!en?value:value.replace('.',','))+'</b><span>'+title+icon('right')+'</span>'))}</div>
  <small>${t('Στοιχεία 2026 · Άδεια σχολής από το 1997 · Εκπαιδευτικό κέντρο EFR 28559','2026 figures · School licensed since 1997 · EFR Training Centre 28559')}</small></section>`;
}
function homeTrust() {
  return `<section class="wrap pad trust">${head('ENAK',L('reviews'))}${testimonials(true)}
   <div class="trust-projects">${eye(t('Συνεργασίες','Partnerships'))}<h2>${t('Από την Τήνο στη Θήρα','From Tinos to Thira')}</h2>
   <p>${t('Δες πώς οργανώνεται η ναυαγοσωστική κάλυψη σε νησιωτικές ακτές, δημόσια κολυμβητήρια και εγκαταστάσεις φιλοξενίας.','Explore lifeguard services on island beaches, at municipal pools and in hospitality.')}</p>
   ${jumpList(['projects','coverage','quote'])}</div></section>`;
}
function projectList() {
  return `<div class="project-list">${join(chapterRows('projects'),([title,scope],i)=>`<article>
  <span>${String(i+1).padStart(2,'0')}</span><h2>${esc(title)}</h2><p>${esc(scope)}</p></article>`)}</div>
  <p>${t('Επιλογή από το αρχείο συμβάσεων της ΕΝΑΚ. Οι περίοδοι αφορούν τα έργα που αναφέρονται.','Selected ENAK contracts. The dates refer to the listed projects.')}</p>
  ${jumpList(['gallery','coverage','municipal','quote'])}`;
}
function compareGrid() {
  return `<div class="wrap compare-table"><h2>${t('Οι δύο διαδρομές δίπλα δίπλα','Compare the two routes')}</h2><table>
  <thead><tr><th>${t('Κριτήριο','Topic')}</th><th>${shortName('beach')}</th><th>${shortName('pool')}</th></tr></thead>
  <tbody>${join([
    [t('Διάρκεια','Duration'),tr(schools.beach.duration),tr(schools.pool.duration)],
    [t('Πρακτική','Practice'),t('Πισίνα και θάλασσα','Pool and sea'),t('Θερμαινόμενη πισίνα','Heated pool')],
    [t('Τίτλος','Credential'),t('Άδεια από τη Λιμενική Αρχή μετά τις εξετάσεις','Port Authority licence after exams'),t('Βεβαίωση επιτυχίας εξετάσεων πισίνας','Pool exam certificate')],
    [t('Εργασία','Employment'),t('Οργανωμένες παραλίες, θέρετρα','Organised beaches, resorts'),t('Πισίνες τουριστικών καταλυμάτων','Hotel pools')],
    [t('Κόστος','Fees'),coursePrice('beach')+' + '+coursePrice('boat')+t(' αν χρειάζεσαι Ταχύπλοο',' if you need powerboat training'),coursePrice('pool')+t(' ή ',' or ')+money(price('poolOnly',true))+t(' με έκπτωση',' with discount')],
    [L('documents'),more('shoreDocs',shortName('beach')),more('poolDocs',shortName('pool'))],
  ],([key,b,p])=>'<tr><th scope="row">'+key+'</th><td>'+b+'</td><td>'+p+'</td></tr>')}</tbody></table>
  ${jumpList(infoLinks.compare)}</div>`;
}
function newDestination(id) {
  const wrap = (body,lead='') => pageTitle(L(id),mark(),lead)+'<section class="wrap pad academy-page">'+body+'</section>';
  switch(id) {
    case 'reviews': return wrap(testimonials()+jumpList(['team','schools']));
    case 'projects': return wrap(projectList());
    case 'pathway': return wrap('<div class="pathway">'+chapters(id)+'</div>'+jumpList(['compare','checklist','exams','renewal','career'])+officialLinks('beach'));
    case 'eventCover': case 'raceCover':
      return cover(L('services'),L(id),id==='raceCover'?45:59,'',link('quote/'+id,L('quote')+icon('right'),'btn'))+
        '<section class="wrap pad academy-page">'+chapters(id)+jumpList(['projects','coverage','contact'])+'</section>';
    case 'helpDesk': return wrap('<div class="desk-grid">'+join([
      [t('Θέλω να ξεκινήσω','Getting started'),['finder','pathway','compare','costs','interest']],
      [t('Ετοιμάζω αίτηση','Preparing an application'),['classes','checklist','documents','registration']],
      [t('Έχω ήδη τίτλο','Already qualified'),['renewal','renew','exams','career']],
      [t('Εκπροσωπώ επιχείρηση','For organisations'),['projects','hotelStaff','coverage','business','quote']]
    ],([title,ids])=>'<div><h2>'+title+'</h2>'+rowLinks(ids)+'</div>')+'</div>'+jumpList(['office','contact','faq']));
    case 'interest': case 'hotelStaff': return simpleForm(id);
    default: return wrap(planner(id));
  }
}
function bookFinder() {
  return `<div class="book-finder"><label>${t('Ποιο βιβλίο μου ταιριάζει;','Find a guide')}
    <select id="book-topic">${join(t(['Πρόληψη στην ακτή','Ταχύπλοο','Οικογένεια','Σενάρια διάσωσης','Πρώτες βοήθειες','Συλλογή τριών οδηγών'],['Beach prevention','Powerboats','Family','Rescue scenarios','First aid','Three-guide set']),(v,i)=>'<option value="'+i+'">'+v+'</option>')}</select></label>
    <div id="book-suggestion" aria-live="polite">${bookSuggestion(0)}</div></div>`;
}
function bookSuggestion(i) {
  return btn('guideBook:'+i,esc(books[i][en?2:1])+icon('down'),'line');
}
function additionalFields(id,input,select) {
  if (id==='hotelStaff') return input('hotel',L('hotels'))+input('place',t('Περιοχή','Location'))+
    select('position',t('Ειδικότητα','Role'),['beach','pool'])+input('number',t('Θέσεις','Vacancies'),'number')+
    input('from',t('Από','From'),'date')+input('to',t('Έως','Until'),'date')+
    input('shift',t('Ωράριο και παροχές','Shifts and benefits'))+input('housing',t('Διαμονή','Accommodation'),'text',false);
  if (id==='interest') return '<label>'+L('schools')+'<select name="programme">'+options(schoolIds,part,L)+'</select></label>'+
    select('need',t('Τι χρειάζεσαι;','What do you need?'),['registration','renew','compare'])+
    input('time',t('Πότε σε βολεύει να μιλήσουμε;','Best time to call'),'text',false);
  if (id==='jobsBeach'||id==='jobsPool') return input('issuer',t('Σχολή αποφοίτησης','Training provider'))+
    input('valid',t('Λήξη τίτλου','Qualification expiry'),'date')+input('until',t('Διαθεσιμότητα έως','Available until'),'date',false);
  if (id==='teach') return input('subject',t('Αντικείμενο διδασκαλίας','Teaching specialism'))+
    input('background',t('Πιστοποιήσεις και εμπειρία','Qualifications and experience'));
  return '';
}
const worldUrls = [
  "https://www.ilsf.org/",
  "https://www.ilcor.org/",
  "https://www.who.int/health-topics/drowning",
  "https://www.international-maritime-rescue.org/",
  "https://www.rlsscommonwealth.org/",
  "https://europe.ilsf.org/",
  "https://rnli.org/",
  "https://www.rlss.org.uk/",
  "https://www.dlrg.de/",
  "https://www.erc.edu/",
  "https://rfess.es/",
  "https://www.slrg.ch/de",
  "https://www.livredning.no/",
  "https://svenskalivraddningssallskapet.se/",
  "https://www.usla.org/",
  "https://www.redcross.org/",
  "https://www.lifesavingsociety.com/",
  "https://www.nasar.org/",
  "https://jla-lifesaving.or.jp/",
  "https://www.hkclss.org.hk/",
  "https://www.slss.org.sg/",
  "https://www.lifesavingindia.org/",
  "https://sls.com.au/",
  "https://www.royallifesaving.com.au/",
  "https://www.surflifesaving.org.nz/",
  "https://lifesaving.co.za/",
  "https://www.nsri.org.za/"
];

function internationalDirectory() {
  const regions=t(['Διεθνείς','Ευρώπη','Αμερική','Ασία','Αυστραλία και Ωκεανία','Αφρική'],
    ['International','Europe','Americas','Asia','Australia and Oceania','Africa']);
  const edges=[0,5,14,18,22,25,27], orgs=chapterRows('world');
  return join(regions,(name,index)=>fold(name+' · '+(edges[index+1]-edges[index]),
    join(orgs.slice(edges[index],edges[index+1]),([title,description],j)=>
      '<p>'+ext(worldUrls[edges[index]+j],esc(title))+'</p><p>'+esc(description)+'</p>'),index===0))+
    '<h3>'+t('Εργασία στο εξωτερικό','Working abroad')+'</h3>'+chapters('abroad')+jumpList(['career','jobsBeach','jobsPool']);
}
function evaluationFields() {
  const scores=t(['Ανεπαρκές','Κάτω από το απαιτούμενο','Επαρκές','Καλό','Άριστο'],
    ['Inadequate','Below standard','Adequate','Good','Excellent']);
  const rating=(heading,desc,i)=>`<label>${esc(heading)}${i<4?'<br><small>'+esc(desc)+'</small>':''}
    <select name="rating${i}" required><option value="">${t('Επίλεξε','Choose')}</option>
    ${join(scores,(v,k)=>'<option value="'+(k+1)+'">'+(k+1)+' · '+v+'</option>')}
    ${i>=4?'<option value="na">'+esc(desc)+'</option>':''}</select></label>`;
  return `<label>${L('schools')}<select name="school">${options(['beach','pool','aid','boat'],'',L)}</select></label>
    <label>${t('Δοκιμαστικός εκπαιδευτής','Example instructor')}<select name="teacher">
    ${options(['A','B','C','D'],'',id=>t('Εκπαιδευτής ','Instructor ')+id)}</select></label>
    ${join(chapterRows('evaluation'),([a,b],i)=>rating(a,b,i))}`;
}
function beachOrientation() {
  const rows=t([
    ['Πού δίνω εξετάσεις για την άδεια Ακτής;','Στη Λιμενική Αρχή','Στο ξενοδοχείο',0],
    ['Πού γίνεται η πρακτική;','Μόνο στην αίθουσα','Σε πισίνα και θάλασσα',1],
    ['Τι ακολουθεί την αποφοίτηση;','Αυτόματη έκδοση άδειας','Χωριστή διαδικασία αδειοδότησης',1],
    ['Πού ελέγχω τα δικαιολογητικά;','Στο e-ΔΛΑ','Στο δελτίο καιρού',0]
  ],[
    ['Who administers beach licensing exams?','Port Authority','Hotel',0],
    ['Where are the practical sessions?','Classroom only','Pool and open water',1],
    ['What follows graduation?','An automatic licence','A separate licensing procedure',1],
    ['Where can I check the required paperwork?','e-ΔΛΑ','Weather forecast',0]
  ]);
  return '<h3>'+t('Γνωριμία με τη σχολή · 4 ερωτήσεις προσανατολισμού','Course orientation · 4 introductory questions')+'</h3>'+
    join(rows,([q,a,b,index],i)=>'<div class="orientation"><p>'+esc(q)+'</p>'+
      join([a,b],(s,j)=>btn('answer:'+(j===index?'yes':'no')+':'+i,esc(s),'chip'))+
      '<p id="result-'+i+'" aria-live="polite"></p></div>');
}
