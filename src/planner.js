// All amounts use cents. Dates are local calendar dates, never fabricated times or capacity.
const calendarFields = () => academy.calendar.el.map(r=>r[1]);
const isoOK = v => /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) &&
  new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
function validCalendar(rows) {
  const values=rows.map(r=>r[1]);
  return values.length===14 && values.slice(0,8).every(v=>/^\d{1,5}(\.\d{1,2})?$/.test(v)&&Number(v)>0)
    && +values[0]>=+values[1] && +values[7]>=+values[6] && +values[5]<100
    && values.slice(8,11).every(v=>v==='-' || (v.startsWith('weekly:') && isoOK(v.slice(7))) || v.split(',').every(d=>isoOK(d.trim())))
    && /^[0-5](\.\d{1,2})?$/.test(values[11]) && +values[11]<=5 && /^\d{1,7}$/.test(values[12]) && isoOK(values[13]);
}
function athensToday() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Athens',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
const formatISO = iso => !iso ? t('Σε συνεννόηση','By arrangement') :
  new Intl.DateTimeFormat(en?'en-GB':'el-GR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'));
function classDates(value,today) {
  if (!value.startsWith('weekly:'))
    return [...new Set(value.split(',').map(d=>d.trim()).filter(d=>isoOK(d)&&d>=today))].sort();
  const first=Date.parse(value.slice(7)),week=7*86400000;
  const offset=Math.max(0,Math.ceil((Date.parse(today)-first)/week));
  return [0,1,2,3].map(i=>new Date(first+(offset+i)*week).toISOString().slice(0,10));
}
let catalogueDay;
function loadCatalogue() {
  const v=calendarFields();
  const [base,coast,boat,pool,exam,,greek,efr]=v.slice(0,8).map(n=>Math.round(Number(n)*100));
  const fees={coast,boatOnly:boat,poolOnly:pool,greek,efr,double:efr,coastBoat:coast+boat,
    full:coast+pool+greek,poolAid:pool+greek};
  for (const [k,cents] of Object.entries(fees)) offers[k][1]=cents;
  const today=athensToday();
  catalogueDay=today;
  for (const [i,id] of ['beach','pool','aid'].entries()) {
    schools[id].dates=classDates(v[8+i],today);
  }
  return {base,exam,percent:+v[5],discount:Math.round(pool*Number(v[5])/100)};
}
let tuition = loadCatalogue();
const starts = id => schools[id].dates || [];
const startLabel = (id,n=0) => formatISO(starts(id)[n]);
const needsQuote = k => offers[k][1]===null;
const displayPrice = k => needsQuote(k) ? t('Κατόπιν αιτήματος','On request') : money(price(k));
function instalments(total,count) {
  return Array.from({length:count},(_,i)=>Math.floor(total/count)+(i<total%count?1:0));
}
function paymentTerms(k,discount=false) {
  if (needsQuote(k)) return '<p>'+t('Η γραμματεία επιβεβαιώνει το κόστος και την ημερομηνία.','The office will confirm the price and date.')+'</p>';
  let due = price(k,discount), out='';
  if (has(k,'beach') && tuition.base>offers.coast[1]) {
    const saved=tuition.base-offers.coast[1];
    out+='<p><strong>'+t('Όφελος ','Save ')+money(saved)+'</strong></p>';
  }
  if (has(k,'boat')) {
    due-=offers.boatOnly[1];
    out+='<p>'+t('Στη γραμματεία για το Ταχύπλοο','Powerboat payment at the office')+' · '+money(offers.boatOnly[1])+'</p>';
    if (due) out+='<p>'+t('Χωριστά για την Ακτή','Separate beach course fee')+' · '+money(due)+'</p>';
  }
  if (k==='poolOnly') {
    due-=tuition.exam;
    out+='<p>'+t('Δόσεις μόνο στα δίδακτρα. Χωριστά εξέταστρα ','Tuition instalments only. Separate exam fee ')+money(tuition.exam)+'</p>';
  }
  if (['coast','coastBoat','poolOnly'].includes(k))
    out+=fold(t('Άτοκες δόσεις με πιστωτική κάρτα','Interest-free credit card instalments'),
      join([2,3,4],n=>'<p>'+n+' · '+instalments(due,n).map(money).join(' + ')+'</p>'));
  return out;
}
function amountTable(k,discount=false) {
  return fees(k,discount)+feeNotes(k)+'<div class="sum"><span>'+t('Σύνολο','Total')+'</span><strong>'+
    (needsQuote(k)?displayPrice(k):money(price(k,discount)))+'</strong></div>'+paymentTerms(k,discount);
}
function officeOnly(k) {return needsQuote(k) || k==='boatOnly'}
function actionLabel(k,txt) {
  if (k==='coastBoat') return t('Εγγραφή μόνο στην Ακτή','Enrol for beach only');
  if (k==='boatOnly') return t('Μίλησε με τη γραμματεία','Contact the office');
  if (needsQuote(k)) return L('interest');
  return txt;
}
const official = {
  beach:'https://edla.hcg.gr/apptypes/detail/adeia-nayagososti/',
  renew:'https://edla.hcg.gr/apptypes/detail/aitisi-ananeosis-adeias-nayagososti/',
  pool:'https://www.elinyae.gr/ethniki-nomothesia/ya-103992022-fek-2621b-3052022',
  amendment:'https://www.elinyae.gr/ethniki-nomothesia/ya-65842024-fek-2213b-1142024'
};
function officialLinks(id,renew=false) {
  return '<div class="academy-links">'+(id==='beach'?
    ext(official[renew?'renew':'beach'],t('Επίσημη διαδικασία e-ΔΛΑ','Official e-ΔΛΑ procedure')):
    ext(official.pool,t('Απόφαση 10399/2022','Decision 10399/2022'))+ext(official.amendment,t('Τροποποίηση 6584/2024','Amendment 6584/2024')))+'</div>';
}
const chooseField = (id,title,choices,selected) => '<label>'+title+'<select id="'+id+'">'+
  join(choices,([key,label])=>'<option value="'+key+'"'+(key===selected?' selected':'')+'>'+label+'</option>')+'</select></label>';
const courseSelect = () => chooseField('route',L('schools'),['beach','pool'].map(k=>[k,L(k)]),part);
const ageSelect = () => chooseField('bracket',t('Ηλικιακή κατηγορία','Age group'),[
  ['young',t('18 έως 45 ετών','18 to 45')],['middle',t('Άνω των 45 έως 55','Over 45 to 55')],['older',t('Άνω των 55','Over 55')],
  ['other',t('Κάτω των 18 ή εκτός ορίων','Under 18 or outside the age range')]]);
const checkField = (id,text) => '<label class="tick"><input type="checkbox" id="'+id+'"><span>'+text+'</span></label>';
function planner(id) {
  if (id==='finder') return '<div class="plan" id="finder">'+finderStep([])+'</div>';
  const renew=id==='renewal',cost=id==='costs';
  const fields= cost ? chooseField('programme',t('Επίλεξε πρόγραμμα','Select a programme'),
    ['coast','coastBoat','poolOnly','poolAid','full','greek','efr','double','children','boatOnly','start','tech','prep'].map(k=>[k,offerName(k)]),part)+
    '<div id="discount-field">'+checkField('discounted',t('Δικαιούμαι έκπτωση στα δίδακτρα πισίνας','I qualify for a pool tuition discount'))+'</div>' :
    courseSelect()+ageSelect()+(renew?
    '<label>'+t('Ημερομηνία λήξης που αναγράφεται στον τίτλο','Expiry date printed on the credential')+'<input id="expires" type="date" min="1990-01-01" max="2100-12-31"></label>':
    chooseField('purpose',t('Στάδιο','Stage'),[['school',t('Εγγραφή στη σχολή','School admission')],['issue',t('Πρώτη έκδοση','First issue')],['renew',L('renew')]])+
    '<label>'+t('Προαιρετικό κόστος ανά ιατρική επίσκεψη (€)','Optional fee per medical appointment (€)')+
    '<input id="appointment" type="number" step="0.01" min="0" max="10000" inputmode="decimal" placeholder="0"></label>');
  return `<div class="planner" data-plan="${id}"><div class="plan-form">${fields}
    <small>${cost?demo():t('Οι επιλογές μένουν μόνο στη σελίδα. Επιβεβαίωσε με τη γραμματεία τα στοιχεία πριν προχωρήσεις.','Your choices stay on this page. Confirm the details with the office before proceeding.')}</small></div>
    <div class="plan-result" aria-live="polite"></div></div>${jumpList(cost?['compare','checklist','interest']:['documents','renew','contact'])}`;
}
const val = id=>$('#'+id)?.value;
function refreshPlan() {
  const box=$('[data-plan]');
  if (!box) return;
  const plan=box.dataset.plan, output=$('.plan-result',box);
  if (plan==='costs') {
    const k=val('programme'), discount=has(k,'pool')&&$('#discounted').checked;
    $('#discount-field').hidden=!has(k,'pool');
    const id=offers[k][2];
    output.innerHTML='<h2>'+offerName(k)+'</h2>'+amountTable(k,discount)+
      (has(k,'pool')?'<p>'+discountCopy()+'</p>':'')+jumpList([id,officeOnly(k)||!starts(id).length?'interest':'registration']);
    return;
  }
  const route=val('route'),beach=route==='beach',age=val('bracket'),renew=plan==='renewal'||val('purpose')==='renew';
  if (age==='other') {
    output.innerHTML='<p>'+t('Ζήτησε ατομική καθοδήγηση για τις ηλικιακές προϋποθέσεις.','Ask the office about age requirements.')+'</p>'+more('contact');
    return;
  }
  let body='<h2>'+L(route)+'</h2>';
  if (age==='older') body+='<p>'+t('Για ηλικία άνω των '+(beach?60:65)+' ετών ζήτησε ειδικό έλεγχο από τη γραμματεία.','If you are over '+(beach?60:65)+', ask the office for an individual check.')+'</p>';
  body+=plan==='renewal'?renewalText(beach,age):documentList(beach,age,renew);
  output.innerHTML=body+officialLinks(route,renew);
}
function renewalText(beach,age) {
  const years=age==='young'?4:age==='middle'?2:1, date=val('expires');
  let intro='<p>'+t('Συνήθης διάρκεια για την κατηγορία σου','Typical duration for your age group')+' · <b>'+years+' '+(years===1?t('έτος','year'):t('έτη','years'))+'</b></p>';
  if (!beach) intro+='<p>'+t('Για ορισμένα τουριστικά καταλύματα ισχύουν εξαιρέσεις. Ζήτησε επιβεβαίωση με βάση το κατάλυμα και τη βεβαίωσή σου.','Exceptions apply to some accommodation. Check the property type and certificate with the school.')+'</p>';
  if (!isoOK(date)||!$('#expires').validity.valid) return intro+'<p>'+t('Συμπλήρωσε τη λήξη για να δεις το τελευταίο εξάμηνο ισχύος.','Enter the expiry date to see the last six months of validity.')+'</p>';
  const [y,m,d]=date.split('-').map(Number);
  const from=new Date(Date.UTC(y,m-7,Math.min(d,new Date(Date.UTC(y,m-6,0)).getUTCDate()))).toISOString().slice(0,10);
  const today=athensToday();
  const label=today>date?t('Η ημερομηνία πέρασε. Επικοινώνησε με τον αρμόδιο φορέα.','The date has passed. Contact the issuing authority.'):
    today>=from?t('Βρίσκεσαι στο τελευταίο εξάμηνο.','You are in the final six months.'):t('Προγραμμάτισε την ανανέωση.','Plan your renewal.');
  return intro+'<h3>'+label+'</h3><p>'+formatISO(from)+' – '+formatISO(date)+'</p><p>'+esc(chapterRows('renew')[beach?0:1][1])+'</p>'+more('checklist/'+(beach?'beach':'pool'),L('checklist'));
}
function documentList(beach,age,renew) {
  const school=val('purpose')==='school', older=age!=='young';
  const list=[t('Ταυτότητα ή αποδεκτό έγγραφο ταυτοποίησης','ID or accepted identification document')];
  if (school) list.push(t('Αίτηση και πρόσφατη φωτογραφία προσώπου σε λευκό φόντο','Application and recent face photo on white'));
  else if (renew) list.push(t('Αντίγραφο υφιστάμενης άδειας ή βεβαίωσης','Current licence or certificate'));
  else if (beach) list.push(t('Πιστοποιητικό σπουδών και άδεια χειριστή ταχυπλόου','Training certificate and powerboat licence'),
    t('Έλεγχος παραβόλων και αίτηση e-ΔΛΑ','Check fees and complete the e-ΔΛΑ application'));
  else list.push(t('Συνεννόηση με τη σχολή για τη συμμετοχή στις εξετάσεις','Arrange the assessment with your school'));
  const visits=t(['Καρδιολόγος','Ψυχίατρος','Δερματολόγος','Παθολόγος, γενικός ιατρός ή ιατρός εργασίας'],['Cardiologist','Psychiatrist','Dermatologist','Internist, GP or occupational physician']);
  if (older) visits.push(...t(['Πνευμονολόγος','Οφθαλμίατρος'],['Pulmonologist','Ophthalmologist']));
  if (beach && renew && !older) list.push(t('Επικαιροποίηση πρώτων βοηθειών και χρήσης ΑΕΑ','Current first aid and AED certificate'));
  if (!beach && renew) list.push(t('Επανάληψη θεωρίας πρώτων βοηθειών και έλεγχος αθλητικών δοκιμασιών με τη σχολή','Check the first aid refresher and swimming tests with the school'));
  const items=list.concat(visits);
  const cost=Number(val('appointment'));
  return '<p>'+t('Λίστα προετοιμασίας της ΕΝΑΚ. Για τον φάκελο και την ισχύ των βεβαιώσεων έλεγξε τις επίσημες οδηγίες.','ENAK preparation list. Check the official requirements and certificate validity periods.')+'</p>'+
    '<output id="checked-total">0 / '+items.length+'</output><div class="checks">'+join(items,(s,i)=>checkField('task-'+i,s))+'</div>'+
    '<p>'+t('Εκτίμηση για ιατρικές επισκέψεις','Estimated appointment fees')+' · '+visits.length+' × '+
    (cost>0&&$('#appointment').validity.valid?money(Math.round(cost*100))+' = <b>'+money(visits.length*Math.round(cost*100))+'</b>':t('συμπλήρωσε κόστος','enter a fee'))+'</p>'+
    '<p>'+t('Δεν περιλαμβάνονται παράβολα ή άλλες εξωτερικές δαπάνες.','Government fees and other third-party costs excluded.')+'</p>';
}

function discountCopy() {
  const discount=tuition.percent+'%', exam=money(tuition.exam);
  return t('Φοιτητές, άνεργοι, πολύτεκνοι και ένστολοι με δικαιολογητικό έχουν έκπτωση '+discount+' στα δίδακτρα. Τα εξέταστρα παραμένουν '+exam+'.',
    'Students, unemployed people, large families and uniformed personnel qualify for '+discount+' off tuition with supporting documents. Exam fee unchanged at '+exam+'.');
}
function finderStep(answers) {
  const [goal,place,experience]=answers;
  const questions=[
    [t('Τι θέλεις να πετύχεις;','What is your goal?'),[
      ['job',L('career')],['skills',t('Να αποκτήσω μια δεξιότητα','Learn a skill')],['renew',L('renew')]]],
    [t('Τι σε ενδιαφέρει περισσότερο;','Which setting interests you?'),
      (goal==='renew'?['beach','pool']:['beach','pool','aid','boat','swim']).map(id=>[id,shortName(id)])],
    [t('Ποιο από τα παρακάτω σε περιγράφει;','Which best describes you?'),[
      ['begin',t('Μαθαίνω ακόμα κολύμβηση','I am learning to swim')],
      ['ready',t('Κολυμπάω με άνεση','I am a confident swimmer')],
      ['trained',t('Έχω ήδη εκπαίδευση','I have previous training')]]],
  ];
  const back=answers.length?btn('find:'+answers.slice(0,-1).join(','),t('Πίσω','Back'),'line'):'';
  if (!experience) {
    const [question,choices]=questions[answers.length];
    return eye((answers.length+1)+' / 3')+'<h2 tabindex="-1">'+question+'</h2><div class="finder-grid">'+
      join(choices,([key,label])=>btn('find:'+answers.concat(key).join(','),label+icon('right'),'line'))+'</div>'+back;
  }
  const route=goal==='renew'?'renewal':experience==='begin'&&['pool','beach'].includes(place)?'swim':place;
  const desc=route==='renewal'?t('Δες τις προθεσμίες που αντιστοιχούν στον τίτλο σου.','Review the dates for your qualification.'):
    introText(route,tr(schools[route].intro));
  return eye(t('Η πρότασή μας','Our suggestion'))+'<h2 tabindex="-1">'+L(route)+'</h2><p>'+desc+'</p>'+
    (route==='renewal'?'':'<p>'+coursePrice(route)+' · '+startLabel(route)+'</p>')+
    '<div class="academy-links">'+link(route+(route==='renewal'?'/'+place:''),L(route)+icon('right'),'btn')+
    more('interest/'+place,L('interest'))+(goal==='job'?more('career'):'')+back+btn('find:',t('Από την αρχή','Start again'),'line')+'</div>';
}
function planInput(el) {
  if (el.id==='book-topic') $('#book-suggestion').innerHTML=bookSuggestion(+el.value);
  if (!el.closest('[data-plan]')) return;
  if (!el.closest('.checks')) {
    const checked=el.id==='appointment'?$$('.checks input:checked').map(node=>node.id):[];
    refreshPlan();
    for (const id of checked) $('#'+id).checked=true;
  }
  if ($('#checked-total')) $('#checked-total').textContent=$$('.checks input:checked').length+' / '+$$('.checks input').length;
}

function officeNotice() {
  const now=athensToday();
  if (now<'2026-12-28'||now>='2027-01-11') return '';
  return '<p class="notice">'+t('Η γραμματεία ανοίγει ξανά τη Δευτέρα 11 Ιανουαρίου 2027. Ωράριο Δευτέρα έως Παρασκευή 10:00–18:00.',
    'The office reopens on Monday 11 January 2027. Office hours are Monday to Friday, 10:00–18:00.')+'</p>';
}
