// Public questions embedded in the ENAK pool practice pages (WordPress 11080 and 11083).
// Keep the Greek wording, supplied keys and explanatory notes together. No result storage.
let studySession, studyTimer;
function endPractice() {
  if (studyTimer) clearInterval(studyTimer);
  studyTimer=studySession=null;
}
const studyTopics = () => t(
  ['Πρώτες Βοήθειες & ΚΑΡΠΑ','Νομοθεσία & Κανονισμοί Πισίνας','Τεχνικές Διάσωσης & Πρόληψη','Εξοπλισμός & Σήμανση','Λειτουργία & Υγιεινή Πισίνας'],
  ['First Aid & CPR','Legislation & Pool Regulations','Rescue Techniques & Prevention','Equipment & Signage','Pool Operations & Hygiene']);
function practicePage() {
  return pageTitle(L('testPool'),L('exams'))+`<div class="wrap pad academy-page">
    <p class="lead">${t('Οι 540 ερωτήσεις είναι στα ελληνικά. Εξασκήσου ανά θέμα ή δοκίμασε μία από τις 100 προσομοιώσεις.',
      'The 540 questions and answers are in the original Greek. Practise by topic or try one of 100 timed tests.')}</p>
    <div class="notice">${t('Για μελέτη μόνο. Οι απαντήσεις ακολουθούν το κλειδί του αρχείου της ΕΝΑΚ. Σε ορισμένες ερωτήσεις υπάρχουν νεότερες σημειώσεις. Για τις ισχύουσες οδηγίες ασφάλειας συμβουλεύσου τον εκπαιδευτή σου.',
      'For study only. Answers follow the archived ENAK key. Some questions include updated notes. Confirm current safety guidance with your instructor.')}</div>
    <div id="study" tabindex="-1">${studyMenu()}</div>
    ${jumpList(['pool','exams','eclass'])}</div>`;
}
function studyMenu() {
  if (page==='testBoat') return '<div class="academy-links">'+
    btn('study:practice',t('Μελέτη στα αγγλικά','Study in English'),'line')+
    btn('study:exam',t('Εξέταση στα αγγλικά','Timed test in English'),'btn')+'</div>';
  const tests=poolPractice.t.map((_,i)=>[i,t('Τεστ ','Test ')+(i+1)]);
  return `<div class="desk-grid"><div><h2>${t('Μελέτη','Practice')}</h2>
    <p>${t('Δες αμέσως την απάντηση για κάθε ερώτηση.','Check each answer as you go.')}</p>
    ${chooseField('topic',t('Θεματική','Topic'),[['all',t('Όλες οι ερωτήσεις','All questions')],...studyTopics().map((s,i)=>[i,s])])}
    ${btn('study:practice',t('Ξεκίνα εξάσκηση','Practise'),'btn')}</div>
    <div><h2>${t('Προσομοίωση','Mock exam')}</h2>
    <p>${t('30 ερωτήσεις σε 60 λεπτά. Στόχος 28 σωστές.','30 questions in 60 minutes. Target 28 correct.')}</p>
    ${chooseField('exam-no',t('Αριθμός τεστ','Select test'),tests)}
    ${btn('study:exam',t('Ξεκίνα τεστ','Start exam'),'btn')}</div></div>`;
}
function studyNote(i) {
  if (page==='testBoat') return '';
  const n=poolPractice.notes[i];
  return n?'<p class="notice">'+esc(n[en?'en':'el'])+'</p>':'';
}
function showStudy(s) {
  const i=s.ids[s.pos], q=s.bank.q[i], answer=s.answers[s.pos], reveal=!s.until && answer!==undefined;
  const complete=s.answers.filter(a=>a!==undefined).length;
  const language=s.boat?'en':'el';
  $('#study').innerHTML=`<div class="study-top"><strong>${s.pos+1} / ${s.ids.length} · ${s.boat?L('boat'):studyTopics()[poolPractice.topics[i]]}</strong>
    <span id="study-clock"></span></div><progress value="${complete}" max="${s.ids.length}"></progress>
    <h2 lang="${language}">${esc(q[0])}</h2><div class="study-answers" lang="${language}">
    ${join(q.slice(1,4),(a,j)=>btn('study:answer:'+j,esc(a),'study-answer','aria-pressed="'+(answer===j)+'"'+(reveal?' disabled':'')))}</div>
    ${reveal?'<div role="status"><strong>'+t(answer===q[4]?'Σωστά':'Απάντηση αρχείου',answer===q[4]?'Correct':'Archive key')+'</strong><p lang="${language}">'+esc(q[q[4]+1])+'</p>'+studyNote(i)+'</div>':''}
    <div class="academy-links">
    ${s.pos?btn('study:back',t('Προηγούμενη','Previous'),'line'):''}
    ${s.pos<s.ids.length-1?btn('study:next',t('Επόμενη','Next'),'btn'):''}
    ${complete<s.ids.length?btn('study:skip',t('Πρώτη αναπάντητη','First unanswered'),'line'):''}
    ${btn('study:finish',t('Ολοκλήρωση','Finish'),complete===s.ids.length?'btn':'line')}</div>`;
  studyTick();
}
function studyTick() {
  if (!studySession?.until) return;
  const left=Math.ceil((studySession.until-Date.now())/1000);
  if (left<=0) return studyResult(studySession);
  $('#study-clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}
function studyResult(s) {
  if (studyTimer) clearInterval(studyTimer);
  studyTimer=null;
  const wrong=[], answered=s.answers.filter(a=>a!==undefined).length;
  const review=join(s.ids,(id,i)=>{
    const q=s.bank.q[id],ans=s.answers[i],miss=ans!==q[4];
    if (miss) wrong.push(id);
    if (!miss && (s.boat||!poolPractice.notes[id])) return '';
    return fold((i+1)+' · '+esc(q[0]),'<p>'+t('Επιλογή','Your choice')+' · '+(ans===undefined?'—':esc(q[ans+1]))+'</p>'+
      '<p>'+t('Απάντηση αρχείου','Archive key')+' · '+esc(q[q[4]+1])+'</p>'+studyNote(id));
  });
  const score=s.ids.length-wrong.length;
  s.retry=wrong;
  $('#study').innerHTML='<h2>'+score+' / '+s.ids.length+'</h2><p>'+
    (s.until?t('Στόχος','Target')+' '+s.target+' · ':'')+t('Αναπάντητες','Unanswered')+' '+(s.ids.length-answered)+'</p>'+
    '<div class="academy-links">'+(wrong.length?btn('study:retry',t('Επανάληψη λαθών και κενών','Retry incorrect and skipped questions'),'btn'):'')+
    btn('study:reset',t('Νέα επιλογή','Choose again'),'line')+'</div>'+review;
  $('#study').focus();
}
function practiceAction(action,arg) {
  const exam=action==='exam', topic=val('topic');
  let s=studySession;
  if (action==='reset') {
    endPractice();
    $('#study').innerHTML=studyMenu();
    return;
  }
  if (exam||action==='practice'||action==='retry') {
    const boat=page==='testBoat',bank=boat?boatPractice:poolPractice;
    const ids=action==='retry'?s.retry:boat?bank.q.map((_,i)=>i):exam?bank.t[+val('exam-no')]:
      bank.q.map((_,i)=>i).filter(i=>topic==='all'||bank.topics[i]===+topic);
    endPractice();
    s=studySession={ids,boat,bank,target:boat?18:poolPractice.pm,pos:0,answers:Array(ids.length).fill(undefined),until:exam?Date.now()+bank.dur*60000:0};
    if (exam) studyTimer=setInterval(studyTick,1000);
  } else if (action==='finish' || (s.until&&Date.now()>=s.until)) return studyResult(s);
  else if (action==='answer') s.answers[s.pos]=+arg;
  else if (action==='next') s.pos++;
  else if (action==='back') s.pos--;
  else if (action==='skip') s.pos=s.answers.indexOf(undefined);
  showStudy(s);
  if (action!=='answer') $('#study').focus();
  else if (s.until) $$('.study-answer')[+arg].focus({preventScroll:true});
}
