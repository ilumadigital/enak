// Public copy is plain text. Only these computed values may be interpolated.
function nextDate(id,index=0,genitive=false){
 const iso=starts(id)[index];
 if(!iso)return formatISO('');
 const date=new Date(iso+'T00:00:00Z');
 const day=date.getUTCDay();
 const name=en?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][day]:
 ['Κυριακή','Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο'][day];
 return name+(!en&&genitive&&day!==6?'ς':'')+' '+iso.split('-').reverse().join('/');
}
function seasonValues(){
 const coast=price('coast'), boat=price('boatOnly'), pool=offers.poolOnly[1];
 const {base,exam,discount:saving,percent}=tuition;
 const amounts={coast,boat,base,benefit:base-coast,together:coast+boat,bothBase:base+boat,exam,
  regular:price('poolOnly'),special:price('poolOnly',true),tuition:pool,reduced:pool-saving,saving,
  partPool:Math.ceil(pool/4),partReduced:Math.ceil((pool-saving)/4),partCoast:Math.ceil(coast/4),
  efr:price('efr'),greek:price('greek'),upgrade:price('efr')-price('greek')};
 const [rating,reviews]=calendarFields().slice(11);
 const f=new Intl.NumberFormat(en?'en-IE':'el-GR',{minimumFractionDigits:2,maximumFractionDigits:2});
 return {...Object.fromEntries(Object.entries(amounts).map(([k,v])=>[k,en?'€'+f.format(v/100):f.format(v/100)+'€'])),
  discount:percent,sale:Math.round((1-coast/base)*100),rating:rating.replace('.',t(',','.')),reviews,
  beachStart:nextDate('beach'),beachDay:nextDate('beach',0,true),aidDay:nextDate('aid',0,true)};
}
const copyCache=new Map();
function sectionCopy(section){
 const key=section+Number(en),rows=chapterRows('copy'+section);
 const cache=copyCache.get(key);
 if(cache?.tuition===tuition&&cache.rows===rows)return cache.copy;
 const values=seasonValues();
 const copy=Object.fromEntries(rows.map(([k,v])=>[k,esc(v.replace(/\{(\w+)\}/g,(token,name)=>Object.hasOwn(values,name)?values[name]:token))]));
 copyCache.set(key,{tuition,rows,copy});
 return copy;
}
function seasonIntro(id,copy){
 const intro=cmsIntros.get((en?'en/':'el/')+id);
 return intro?esc(intro):copy.intro;
}
const isHoliday=()=>athensToday()>='2026-12-01'&&athensToday()<'2027-01-11';
const decorated=()=>{const md=athensToday().slice(5);return md>='12-01'||md<'01-07'};
function seasonLogo(){
 const hat=decorated()?'<svg class="winter-cap" aria-hidden="true" viewBox="0 0 42 36"><path fill="#bf1e2e" stroke="white" d="M3 27Q10 -4 23 3L38 15L25 13L30 26Z"/><g fill="white" stroke="#dedede"><circle cx="37" cy="16" r="4"/><rect x="1" y="24" width="32" height="8" rx="4"/></g></svg>':'';
 return '<span class="academy-logo">'+img(logo,mark(),'brand',true)+hat+'</span>';
}
function topNotice(){
 const c=sectionCopy('Home');
 return link('registration','<span>'+(isHoliday()?c.holiday:c.banner)+'</span><b>'+t('Κλείσε Θέση','Book Your Spot')+icon('right')+'</b>','top-notice');
}
const boatSchool=(title,cls='line')=>ext('https://sxolitaxiploon.gr/diploma-taxiploo-skafos/',title,cls);
function navTarget(id,title=L(id)){
 if(id==='boat')return boatSchool(title,'');
 return link(id==='business'?'aid':id,title);
}
function contactTools(){
 return `<div class="season-contact"><div>${phone}<small>${t('Δευτ.–Παρ.','Mon–Fri')} 10:00–18:00</small></div>
 <a href="viber://chat?number=%2B306975825878"><span>Viber · ${t('','+30 ')}6975 825 878</span><small>${t('ΜΟΝΟ SMS','SMS ONLY')}</small></a>
 <a class="line" href="sms:+306975825878">SMS${icon('right')}</a></div>`;
}
const reviewsURL=()=> 'https://search.google.com/local/reviews?placeid=ChIJXwplLVi8oRQRCx-iHEhGbPc&hl='+t('el','en');
function reviewActions(){
 return '<div class="academy-links">'+reviewsLink()+ext('https://search.google.com/local/writereview?placeid=ChIJXwplLVi8oRQRCx-iHEhGbPc',t('Άφησε την αξιολόγησή σου στο Google','Leave your Google review'))+'</div>';
}
const primary=(id,label)=>link(id,label+icon('right'),'btn');
const buttons=(body)=>'<div class="academy-links">'+body+'</div>';
const paragraphs=(...lines)=>join(lines.filter(Boolean),v=>'<p>'+v+'</p>');
function callout(title,body,actions,attr=''){
 return `<section class="season-call" ${attr}><h2>${title}</h2>${paragraphs(body)}${actions?buttons(actions):''}</section>`;
}
function heroOptions(){
 const label=(title,detail)=>'<span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('right');
 return `<div class="hero-options">${btn('scroll:training',label(t('Εκπαίδευση','Training'),t('Δες τιμές & τμήματα','View prices & classes')))}
 ${link('coverage',label(t('Επιχειρήσεις','Businesses'),t('Ζήτησε προσφορά','Request a quote')))}
 ${link('shop',label(t('E-Shop ΕΝΑΚ','ENAK E-Shop'),t('Εξοπλισμός διάσωσης','Rescue equipment')))}</div>`;
}
function homeFinder(){
 const c=sectionCopy('Home'),[h,b]=chapterRows('home')[0];
 const cards={training:['registration','beach','pool','aid','beach'],business:['contact','coverage','academy'],
  jobs:['career','jobsBeach','jobsPool'],tools:['shop','eclass','books','testBeach','testPool','testBoat']};
 return `<section class="wrap academy-home">
  <div class="academy-stats">${join(['google','academy','iso','fleet'],(k,i)=>{
   const label='<b>'+c[k+'Title']+'</b><span>'+c[k+'Body']+icon('right')+'</span>';
   return i?link(['','academy','certificates','coverage'][i],label):ext(reviewsURL(),label,'');
  })}</div>
  ${buttons(more('academy',t('Εταιρικό Προφίλ','Corporate Profile'))+more('coverage'))}
  <div class="season-heading">${head(mark(),c.choose,c.help)}</div>
  <div class="path-grid">${join(Object.entries(cards),([k,links],i)=>`<article>
  <span class="path-index">0${i+1}</span><h3>${c[k+'Title']}</h3><p>${c[k+'Body']}</p>
  <div>${join(links,(id,j)=>more(id,c[k+j]))}</div></article>`)}</div>
  ${quickQuiz()}
  <div class="further-guide"><div><b>${esc(h)}</b><p>${esc(b)}</p></div>${more('finder')}</div>
  </section>`;
}
function homeServices(){
 const c=sectionCopy('Home');
 return `<section class="wrap season-service">${head('ENAK B2B',c.services,c.servicesIntro)}
 <div>${paragraphs(c.nda)}${buttons(primary('contact',t('Ζητήστε προσφορά','Request a quote'))+more('coverage',t('Λύσεις για επιχειρήσεις','Solutions for businesses'))+more('aid',t('Εταιρικές Πρώτες Βοήθειες','Corporate First Aid')))}</div></section>`;
}
function homeTrust(){
 const c=sectionCopy('Home');
 return `<section class="wrap pad trust">${head(c.proofLabel,c.proofTitle,c.proofIntro)}${testimonials(true)}
 <div class="trust-projects">${eye(t('Συνεργασίες','Partnerships'))}<h2>${sectionCopy('Coverage').contracts}</h2>
 ${paragraphs(sectionCopy('Coverage').partnersDetail)}${jumpList(['projects','coverage','quote'])}</div></section>`;
}
function quickQuiz(){
 const c=sectionCopy('Quiz');
 return `<section class="quick-quiz" aria-labelledby="quick-title"><div>${eye(c.eyebrow)}<h2 id="quick-title">${c.title}</h2><p>${c.intro}</p></div>
 <div id="quick-body">${quizStep()}</div></section>`;
}
function quizStep(id='',choice=''){
 const c=sectionCopy('Quiz');
 const courses={beach:['coast','beachOnly','together'],pool:['discount','regular','special'],aid:['first','greek','double']};
 const back=btn('quiz:',icon('back')+t('Πίσω','Back'),'line');
 if(choice)return recommendation(id,choice);
 const labels=id?[...courses[id].slice(1),'flexible']:Object.keys(courses);
 return `<small>${id?t('Βήμα 2 από 2','Step 2 of 2')+' · '+t('Η επιλογή σου','Your choice')+' · '+c[id]:t('Βήμα 1 από 2','Step 1 of 2')}</small>
 <h3 tabindex="-1">${c[id?courses[id][0]:'question']}</h3>
 ${join(labels,key=>btn('quiz:'+(id?id+':':'')+key,'<span><b>'+c[key]+'</b><small>'+c[key+'Note']+'</small></span>'+icon('right'),'quiz-option'))}
 ${id?back:''}`;
}
function recommendation(id,choice){
 const c=sectionCopy('Quiz'),v=seasonValues();
 const info={
 beachOnly:['coastTitle','coast','offer','timing','coastTerm','vat'],
 together:['packageTitle','together','breakdown','coastCost','boatCost','coastOnly'],
 regular:['poolTitle','regular','fees','poolWhen','term','vatPool','eligible'],
 special:['poolTitle','special','reduced','poolWhen','reducedTerm','vatPool','proof'],
 greek:['aidTitle','greek','domestic','aidWhen','noParts','practice','vat','upgrade'],
 double:['bothTitle','efr','value','split','aidWhen','certificates','noParts','vat','clarification']};
 const flexible=choice==='flexible';
 const [heading,amount,...items]=info[choice]||[];
 const before={beachOnly:v.base,together:v.bothBase,special:v.regular}[choice];
 const reserve=primary('registration',choice==='together'?actionLabel('coastBoat'):t('Online Εγγραφή','Register Online'));
 return `<small>${flexible?c.flexible:t('Το πρόγραμμα που σου προτείνουμε','Your recommended program')}</small>
 <h3 tabindex="-1">${flexible?c.flexible+' · '+c[id]:c[heading]}</h3>
 ${flexible?paragraphs(t('Κανονικό πρόγραμμα · ','Regular schedule · ')+c[id+'Note'],c.more,c.extra)+contactTools():
 '<strong class="season-price">'+v[amount]+(['together','double'].includes(choice)?t(' σύνολο',' total'):'')+'</strong>'+
 (before?'<small>'+t('Αρχική τιμή ','Original price ')+before+'</small>':'')+paragraphs(...items.map(k=>c[k]))+
 (choice==='together'?paragraphs(t('0% ΦΠΑ για το πρόγραμμα Ακτής','0% VAT on the Beach program'),officeBoatText())+contactTools():'')+
 '<b>'+t('Επόμενη έναρξη','Next start')+' · '+nextDate(id)+'</b>'}
 ${buttons((flexible?more('contact'):reserve)+more(id,t('Δες το Πρόγραμμα','View Program Details')))}
 ${btn('quiz:'+id,icon('back')+t('Πίσω','Back'),'line')} ${btn('quiz:',t('Νέα επιλογή','Start over'),'line')}`;
}

function courseCopy(id){
 return {beach:'Beach',pool:'Pool',aid:'Aid'}[id];
}
function offerCard(title,cost,lines,action,featured=false,anchor=''){
 return `<article ${anchor?`id="${anchor}"`:''} class="offer-card${featured?' highlight':''}"><h3>${title}</h3>
 ${cost?'<strong class="season-price">'+cost+'</strong>':''}${paragraphs(...lines)}${buttons(action)}</article>`;
}
function pricesView(id){
 if(!courseCopy(id))return '';
 const v=seasonValues(), c=sectionCopy(courseCopy(id)),q=sectionCopy('Quiz');
 const register=(k,txt=t('Εγγραφή','Register'))=>buy(id,k,slot,txt);
 const interest=more('interest/'+id,t('Ενδιαφέρομαι',"I'm interested"));
 let heading,body;
 if(id==='beach'){
  heading=head(c.offer,c.priceTitle,c.priceHelp);
  body=offerCard(t('Έχεις ήδη Άδεια Ταχυπλόου','Already hold a Speedboat Licence'),v.coast,[q.coastTitle+' · '+t('από ','from ')+v.base,q.offer,c.term],register('coast')+interest,false,'licensed')+
  offerCard(t('Δεν έχεις Άδεια Ταχυπλόου','No Speedboat Licence')+' · '+c.all,v.together,[t('Σύνολο εκπαίδευσης ΕΝΑΚ από ','Total training at ENAK from ')+v.bothBase,q.breakdown,c.pathTerm,officeBoatText()],register('coastBoat')+interest,true,'unlicensed');
 }else if(id==='pool'){
  heading=head(L(id),t('Κόστος εκπαίδευσης','Training fees'),c.parts);
  body=offerCard(q.regularNote,v.regular,[q.fees,q.term,q.vatPool],register('poolOnly'))+
  offerCard(q.specialNote,v.special,[q.reduced,t('Όφελος ','You save ')+v.saving,q.reducedTerm,q.vatPool,q.proof],btn('discountPool',t('Εγγραφή με έκπτωση','Register with discount')+icon('right'),'btn'),true);
 }else{
  heading=head('EFR Center #28559',t('Κόστος Πρώτων Βοηθειών & EFR','First Aid & EFR prices'),
    t('Τελικές τιμές. Απαλλάσσεται από ΦΠΑ (εκπαιδευτικό πρόγραμμα).','Final prices. VAT-exempt educational program.')+' · '+q.noParts);
  body=join(['greek','efr','double','children'],k=>offerCard(c[k+'Title'],k==='children'?'':v[k==='greek'?'greek':'efr'],
   [c[k+'Body'],...(k==='children'?[c.childrenDetails,c.childrenCost]:k==='double'?[q.split,q.clarification]:[q.aidWhen,q.practice])],
   k==='children'?primary('interest/aid',L('interest')):register(k,c[k+'Cta']),k==='double'));
 }
 return `<section class="wrap season-prices" id="course-fees">${heading}<div class="offer-grid">${body}</div></section>`;
}
// The training partner and settlement remain separate from the online order.
function officeBoatText(){
 return t('Η εκπαίδευση Χειριστή Ταχυπλόου ('+seasonValues().boat.replace('€',' €')+') υλοποιείται σε συνεργασία με αδειοδοτημένη σχολή χειριστών ταχυπλόων· η κράτηση θέσης και οι λεπτομέρειες εξόφλησης κανονίζονται δια ζώσης μέσω της Γραμματείας της ΕΝΑΚ (Δευτέρα–Παρασκευή 10:00–18:00).',
 'Speedboat Operator training ('+seasonValues().boat+') is delivered in collaboration with a licensed speedboat operator school. Seat booking and payment arrangements are handled in person via the ENAK Secretariat (Monday–Friday 10:00–18:00).');
}
function courseFacts(id){
 const v=seasonValues(),c=sectionCopy(courseCopy(id));
 const cost={beach:c.quick,pool:v.regular+t(' σύνολο · ',' total · ')+v.special+t(' με −',' with −')+
 v.discount+t('% στα δίδακτρα · 0% ΦΠΑ και δόσεις μόνο στα δίδακτρα','% on tuition · 0% VAT and instalments on tuition only'),
 aid:t('Από ','From ')+v.greek+' · EFR '+v.efr+' · '+t('0% ΦΠΑ','0% VAT')};
 const extra=id==='beach'?
   buttons(btn('scroll:licensed',c.licensed,'line')+btn('scroll:unlicensed',c.unlicensed,'line')):'';
 return '<div class="wrap fee-detail">'+(starts(id)[1]?'<p><b>'+t('Μεθεπόμενο τμήμα','Following class')+'</b> · '+nextDate(id,1)+'</p>':'')+
 paragraphs(cost[id])+extra+'</div>';
}
function courseMaterial(id){
 if(!courseCopy(id))return '';
 const c=sectionCopy(courseCopy(id));
 const health=more('post/health',t('Πιστοποιητικό υγείας ναυαγοσώστη','Lifeguard health certificate'));
 if(id==='aid')return `<h3>${t('Τι θα εξασκήσεις στην πράξη','What you will practise hands-on')}</h3>
 <ul class="season-list">${join(['Cpr','Aed','Aid','Emergency'],k=>'<li>'+c['practice'+k]+'</li>')}</ul>${paragraphs(c.credentials)}`;
 const beach=id==='beach';
 return `<h3>${t('Προϋποθέσεις','Requirements')}</h3>${paragraphs(c.guide)}
 ${beach?paragraphs(c.basics,'<b>'+t('Ιατρικές βεβαιώσεις (εντός τελευταίου μήνα)','Medical certificates (issued within the last month)')+'</b> · '+c.doctors,c.filing):''}
 ${buttons(more(beach?'shoreDocs':'poolDocs')+health)}
 <h3>${t('Προετοιμασία εξετάσεων','Exam preparation')}</h3>${paragraphs(c.exam)}
 ${buttons(more('eclass')+more(beach?'testBeach':'testPool')+more('renew'))}
 ${beach?'':callout(c.compareTitle,c.compareBody,more('beach',c.compareCta))}
 <h3>${c.jobTitle||L('career')}</h3>${paragraphs(c.career)}${more('career')}`;
}
function courseEnding(id){
 if(!courseCopy(id))return id==='swim'?reviewActions()+contactTools():'';
 const c=sectionCopy(courseCopy(id)),h=sectionCopy('Home');
 const quote=id==='pool'?'<blockquote>'+c.quote+'</blockquote>':'';
 return `<div class="season-ending">
 ${id==='beach'?reviewActions():`<h3>${id==='pool'?c.reviews:t('Εμπειρίες αποφοίτων','Graduate experiences')}</h3>${quote||paragraphs(h.googleTitle+' · '+h.googleBody)}${reviewActions()}
 ${more('post/water',t('Ασφάλεια παιδιών στο νερό','Child water safety'))}`}
 ${id==='aid'?callout(c.businessTitle,c.businessBody,more('quote/business',c.businessCta),'id="workplace-first-aid"'):''}
 ${callout(starts(id).length?c.final:L('interest'),starts(id).length?(id==='pool'?nextDate(id)+' ':'')+c.finalBody:'',
 primary('registration',t('Κλείσε Θέση Online','Book Your Spot Online'))+more(id==='aid'?'contact':'interest/'+id,id==='aid'?L('contact'):L('interest')))}
 ${contactTools()}</div>`;
}
function programNote(id){
 const h=sectionCopy('Home'),q=sectionCopy('Quiz');
 const text={beach:sectionCopy('Beach').quick+' · '+seasonValues().together+' · '+q.breakdown+' · '+officeBoatText(),pool:h.poolDetails,aid:h.aidDetails,boat:h.boatStart+(isHoliday()?t(' (από 11/01/2027)',' (from 11/01/2027)'):'')};
 return text[id]?'<small class="calendar-copy">'+text[id]+'</small>':'';
}
function coverageSections(){
 const c=sectionCopy('Coverage');
 const choices=['public','hotels','sport','pools','events'];
 const targets=['municipal','hotels','raceCover','hotelStaff','eventCover'];
 return `<nav class="route-lines">${join(choices,(k,i)=>more(targets[i],'0'+(i+1)+' · '+c[k]))}</nav>
 <h2>${t('Η επιχειρησιακή δύναμη της ΕΝΑΚ','ENAK operational capacity')}</h2>
 <div class="offer-grid">${join(['fleet','iso','school','partners'],k=>`<article class="proof-item"><h3>${c[k+'Title']}</h3><p>${c[k+'Detail']}</p></article>`)}</div>
 <h3>${c.contracts}</h3>${projectList()}${paragraphs(sectionCopy('Home').nda)}
 ${join(['public','hotels','sport','private'],(k,i)=>'<h3>'+(i<3?'0'+(i+1)+' · ':'')+c[k]+'</h3>'+paragraphs(c[k+'Body']))}
 ${paragraphs(c.cross)}${buttons(more('aid/workplace-first-aid',L('business'))+more('shop'))}`;
}
function careerSections(){
 const c=sectionCopy('Career');
 return `<h2 id="enak-career-form">${t('Διάλεξε τον ρόλο σου','Choose your role')}</h2>
 <div class="offer-grid">${join(['beach','pool','teach','hiring'],(k,i)=>offerCard(c[k+'Title'],'',[c[k+'Body']],more(['jobsBeach','jobsPool','teach','hiring'][i],t('Αίτηση','Apply'))))}</div>
 <h2>${t('Πώς λειτουργεί','How it works')}</h2>
 <ol class="season-list">${join([1,2,3,4],n=>'<li><b>'+c['step'+n+'Title']+'</b> · '+c['step'+n+'Body']+'</li>')}</ol>
 <h3>${t('Παρακολούθηση Αίτησης','Track Your Application')}</h3>
 ${paragraphs(c.track)}${simpleForm('status',true)}
 <h2 id="career-training">${c.trainingTitle}</h2>${paragraphs(c.trainingBody,c.trainingVat)}
 ${join(['coast','water','aid'],(k,i)=>`<h3>${c[k+'Title']}</h3>${paragraphs(c[k+'Body'])}${i===0?paragraphs(sectionCopy('Quiz').breakdown,officeBoatText()):''}${more(['beach','pool','aid'][i])}`)}
 ${buttons(primary('schools',t('Βρες το πρόγραμμά σου','Find Your Program'))+more('registration'))}
 <h2>${c.proofTitle}</h2>${paragraphs(c.proofBody,c.proofNda)}
 ${callout(c.businessTitle,c.businessBody,more('coverage',c.businessCta))}`;
}
function renewIntro(){
 const c=sectionCopy('Renew');
 return `<h2>${c.validityTitle}</h2>${paragraphs(c.periods,c.when)}${jumpList(['renewal','checklist'])}
 <h2>${c.exams}</h2>${paragraphs(c.examIntro)}
 ${join(['theory','practice','filing'],k=>'<h3>'+c[k+'Title']+'</h3>'+paragraphs(c[k+'Body']))}
 ${more('post/health',t('Ιατρικές βεβαιώσεις ανά στάδιο','Health certificates by stage'))}`;
}
function renewEnd(){
 const c=sectionCopy('Renew');
 return `<h2>${c.testTitle}</h2>${paragraphs(c.testBody)}${jumpList(['testBeach','testPool','testBoat','eclass','books'])}
 <h2>${c.upgradeTitle}</h2><h3>${c.upgradeAid}</h3>${paragraphs(c.upgradeBody)}${more('aid')}
 <h3>${c.shopTitle}</h3>${paragraphs(c.shopBody)}${more('shop')}
 ${callout(c.helpTitle,c.helpBody,more('documents')+more('career',t('Θέσεις Εργασίας 2027','Jobs 2027'))+more('registration'))}`;
}
function landingPage(id,n,extra,ids){
 const coverage=id==='coverage',career=id==='career';
 const c=sectionCopy(coverage?'Coverage':career?'Career':'Renew');
 const apply=()=>btn('scroll:enak-career-form',t('Κάνε Αίτηση Εργασίας','Apply for a Job')+icon('right'),'btn');
 const quote=t('Ζητήστε προσφορά','Request a quote');
 const actions=coverage?primary('contact',t('Ζητήστε εξατομικευμένη προσφορά','Request a tailored quote'))+more('academy',t('Εταιρικό Προφίλ ΕΝΑΚ','ENAK Company Profile')):
 career?apply()+btn('scroll:career-training',t('Δεν έχω ακόμη άδεια','I Don’t Have a Licence Yet'),'line'):more('renewal');
 return cover(c.eyebrow||c.validity,c.title,n,seasonIntro(id,c),buttons(actions))+
 `<section class="wrap landing-layout pad"><div class="landing-body">
 ${coverage?coverageSections():career?careerSections():renewIntro()+extra}
 ${chapters(id)}${career?'':pageGuide(id)}
 ${coverage?callout(c.final,c.finalBody,btn('scroll:lifeguard-quote-form',quote+icon('right'),'btn')+more('aid/workplace-first-aid',t('Εταιρικές Πρώτες Βοήθειες','Corporate First Aid')))+
 '<div id="lifeguard-quote-form">'+simpleForm('quote',true)+'</div>':
 career?callout(c.finalTitle,c.finalBody,apply()):renewEnd()}
 ${contactTools()}</div>${rowLinks(ids||groups[id]||['contact'])}</section>`;
}


function registrationView(){
 const c=sectionCopy('Registration'),v=seasonValues();
 // Preserve the exact external form values independently of our internal offer keys.
 const choices=en?[
  ['coast','COAST LIFEGUARD',`Beach Lifeguard — 3 weeks (${v.coast} with −${v.sale}%, from ${v.base})`],
  ['poolOnly','POOL LIFEGUARD',`Pool Lifeguard Certificate — 4 days (${v.regular} / ${v.special} with −${v.discount}%)`],
  ['greek','FIRST AID TRAINING (GREEK DEGREE)',`Greek First Aid — 1 day (${v.greek})`],
  ['double','FIRST AID TRAINING (EFR INTERNATIONAL DEGREE)',`International EFR (+ Greek First Aid) — 1 day (${v.efr})`]
 ]:[
  ['full',"3 ΠΤΥΧΙΑ (ΑΚΤΗΣ, ΠΙΣΙΝΑΣ, Α' ΒΟΗΘΕΙΕΣ)",'Ναυαγοσώστης Ακτής + Πισίνας + Πρώτες Βοήθειες'],
  ['poolAid',"2 ΠΤΥΧΙΑ (ΠΙΣΙΝΑΣ, Α' ΒΟΗΘΕΙΕΣ)",'Ναυαγοσώστης Πισίνας + Πρώτες Βοήθειες'],
  ['poolOnly','ΠΤΥΧΙΟ ΠΙΣΙΝΑΣ',`Πιστοποιητικό Ναυαγοσώστη Πισίνας — 4 ημέρες (${v.regular} / ${v.special} με −${v.discount}%)`],
  ['coast','ΠΤΥΧΙΟ ΑΚΤΗΣ',`Ναυαγοσώστης Ακτής — 3 εβδομάδες (${v.coast} με −${v.sale}%, από ${v.base})`],
  ['greek','ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ (ΕΛΛΗΝΙΚΟ ΠΤΥΧΙΟ)',`Ελληνικές Πρώτες Βοήθειες — 1 ημέρα (${v.greek})`],
  ['double','EFR ΠΡΩΤΕΣ ΒΟΗΘΕΙΕΣ (ΔΙΕΘΝΕΣ ΠΤΥΧΙΟ)',`Διεθνές EFR (+ Ελληνικές Πρώτες Βοήθειες) — 1 ημέρα (${v.efr})`]
 ];
 return pageTitle(c.title,t('Online υποβολή 24/7','Online submission 24/7'),c.intro)+
 `<div class="wrap pad landing-layout"><section class="landing-body">
 ${warning()}${contactLine()}
 <h2>${t('Τι θα χρειαστείτε πριν ξεκινήσετε την online εγγραφή','What you’ll need before you start your online registration')}</h2>
 <ul class="season-list">${join(c.required.split(' · '),text=>'<li>'+text+'</li>')}</ul>
 <fieldset class="registration-choices"><legend>${t('Τμήμα ΕΝΑΚ','ENAK Class you will attend')}</legend>
 ${join(choices,([key,value,label])=>`<label><input required type="radio" name="course" value="${esc(value)}" data-offer="${key}"><span>${label}</span></label>`)}
 </fieldset>
 ${paragraphs(c.note0,c.note1)}
 ${buttons(btn('registerClass',t('Συνέχεια','Continue')+icon('right'),'btn')+(basket.length?btn('cart',cartLabel(),'line'):''))}
 ${policyLinks(['training-terms','student-privacy','payment','refunds'])}
 <h3>${t('Χρειάζεστε βοήθεια με την εγγραφή σας; Είμαστε εδώ για εσάς!','Need help with your registration? We’re here for you!')}</h3>
 ${contactTools()}</section>
 <aside>${join(['class','terms','gift','history'],k=>'<div class="benefit"><h3>'+c[k+'Title']+'</h3>'+paragraphs(c[k+'Body'])+'</div>')}</aside></div>`;
}


function contactLine(){
 const dot='<span aria-hidden="true"> ·</span>';
 return `<div class="contact-line"><a href="mailto:info@enak.gr">info@enak.gr${dot}</a>
 <a href="tel:+302109575470">${t('','+30 ')}210 9575 470${dot}</a>
 <span>${t('Δευτέρα–Παρασκευή','Monday–Friday')} 10:00–18:00
 ${isHoliday()?t('(επαναλειτουργία γραφείων 11/01/2027)','(offices reopen 11/01/2027)'):''}</span></div>`;
}
function footerResources(){
 const {rating,reviews}=seasonValues();
 const google=t('Αξιολογήσεις Google','Google Reviews')+' · '+rating+'/5 ('+reviews+')';
 const iso=['14001:2015','22301:2019','45001:2018','9001:2015'];
 return ext(reviewsURL(),google,'')+
 join(iso,(code,i)=>ext(pdfs[1+i],t('Πιστοποίηση ISO '+code,'ISO '+code+' Certification'),''))+
 ext(official.pool,t('ΚΥΑ 10399/2022 — Νόμος Πισίνας','JMD 10399/2022 (pool lifeguard)'),'');
}
// Intentionally empty until approval. Only seven public WebP media IDs, never full PDFs.
const previewPages={};
function bookPreview(code){
 if(!['lg01','lg02','pb01','fs01'].includes(code))return '';
 const ids=previewPages[code]?.[bookLanguage];
 if(!Array.isArray(ids)||ids.length!==7||new Set(ids).size!==7||
    !ids.every(id=>Number.isSafeInteger(id)&&cmsFiles.get(id)?.mime==='image/webp'))return '';
 return fold(t('Δωρεάν Προεπισκόπηση (7 σελίδες)','Free Preview (7 pages)'),
 join(ids,(id,i)=>img(fileUrl(id),t('Σελίδα προεπισκόπησης ','Preview page ')+(i+1),'preview-page')));
}
