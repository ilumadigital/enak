// UI simulation only. This is deliberately tab-local. Nothing here protects real files.
let signedIn = false;
function createStudent(items, email, code) {
  const courses = items
    .flatMap((it) =>
      offers[it.k].slice(2).map((id) => ({
        id,
        offer: it.k,
        day: schools[id].day + it.n * 7,
        approved: false,
        done: [false, false],
      })),
    )
    .sort((a, b) => a.day - b.day);
  return { courses, email, code };
}
function exampleStudent() {
  return createStudent([{ k: 'full', n: 0 }], 'demo@example.invalid', 'DEMO-1996');
}
let student = exampleStudent();
function startStudent() {
  signedIn = false;
  student = createStudent(receipt.items, draft.email, receipt.code);
  $('#paper').replaceChildren();
  refreshStudent();
}
function refreshStudent() {
  headerView();
  if (page === 'profile' || page === 'login') content.innerHTML = studentPage();
}
function clearStudent() {
  signedIn = false;
  student = exampleStudent();
  receipt = null;
  $('#paper').replaceChildren();
  closePanel();
  refreshStudent();
}
function signInPage() {
  return `<section class="wrap sign-in">
   <div class="sign-photo">${img(40, '', '', true)}<div>${eye(mark())}<strong>eClass</strong></div></div>
   <div class="sign-panel">
     ${eye(t('Χώρος μαθητή', 'Student space'))}<h1>${L('login')}</h1>
     <p>${t('Χρησιμοποίησε το email της εγγραφής και τον δοκιμαστικό κωδικό μαθητή. Η γραμματεία ενεργοποιεί το υλικό κάθε σχολής.', 'Use your enrolment email and demo student code. The office activates the materials for each course.')}</p>
     <form id="student-login" autocomplete="off">
       <div class="demo-identity"><small>${receipt ? t('Δοκιμαστική εγγραφή', 'Demo enrolment') : t('Δείγμα λογαριασμού', 'Sample account')} · ${esc(student.code)}</small>
       ${btn('fillLogin', t('Συμπλήρωση στοιχείων', 'Fill in details') + icon('down'), 'text-link')}</div>
       <label>${t('Email εγγραφής', 'Enrolment email')}<input type="email" name="studentEmail" placeholder="demo@example.invalid" autocapitalize="off" autocomplete="off" spellcheck="false" required></label>
       <label>${t('Κωδικός μαθητή', 'Student code')}<input name="studentCode" placeholder="${esc(student.code)}" autocomplete="off" spellcheck="false" maxlength="24" required></label>
       <div role="alert" id="login-error"></div>
       <button class="btn">${t('Σύνδεση', 'Sign in')}${icon('right')}</button>
       <small>${t('Χρησιμοποίησε μόνο πλασματικά στοιχεία. Η δοκιμή μηδενίζεται με ανανέωση της σελίδας.', 'Preview only. Use fictional details. Reloading clears the demo.')}</small>
     </form>
     <div class="sign-links">${btn('cart', t('Νέα εγγραφή', 'Enrol now'), 'line')}${source('e-class', t('Υφιστάμενο eClass ΕΝΑΚ', 'Existing ENAK eClass'))}</div>
   </div>
 </section>`;
}
function fillLogin() {
  const form = $('#student-login');
  if (!form) return;
  form.elements.studentEmail.value = student.email;
  form.elements.studentCode.value = student.code;
  $('#login-error').textContent = '';
  $('button.btn', form).focus({ preventScroll: true });
}
function loginStudent(form) {
  if (
    form.elements.studentEmail.value.trim().toLowerCase() !== student.email.trim().toLowerCase() ||
    form.elements.studentCode.value.trim().toUpperCase() !== student.code
  ) {
    $('#login-error').textContent = t(
      'Τα στοιχεία δεν αντιστοιχούν στη δοκιμή. Πάτησε «Συμπλήρωση στοιχείων».',
      'Those details do not match this demo. Select “Fill in details”.',
    );
    return;
  }
  signedIn = true;
  visit('profile' + (page === 'profile' && ['library', 'schedule', 'file'].includes(part) ? '/' + part : ''));
}
function logoutStudent() {
  signedIn = false;
  $('#paper').replaceChildren();
  visit('login');
}
function studentPage() {
  if (!signedIn) return signInPage();
  const sections = [
    ['', 'user', t('Αρχική', 'Overview')],
    ['library', 'book', t('Υλικό', 'Library')],
    ['schedule', 'calendar', t('Πρόγραμμα', 'Schedule')],
    ['file', 'document', t('Φάκελος', 'My file')],
  ];
  const area = sections.find(([key]) => key === part)?.[0] || '';
  const active = student.courses.filter((c) => c.approved);
  const completed = active.reduce((count, c) => count + c.done.filter(Boolean).length, 0);
  const count = active.length * 2;
  const nextCourse = student.courses[0];

  const pending = student.courses.length - active.length;
  const title = area
    ? {
        library: t('Το υλικό μου', 'My materials'),
        schedule: t('Το πρόγραμμά μου', 'My schedule'),
        file: L('profile'),
      }[area]
    : t('Τα μαθήματά μου', 'My courses');
  const body =
    area === 'library'
      ? student.courses.map(courseLibrary).join('')
      : area === 'schedule'
        ? scheduleTab()
        : area === 'file'
          ? studentFile()
          : `<div class="student-highlight">
   ${img(schools[nextCourse.id].img, '', '', true)}
   <div>${eye(t('Επόμενο μάθημα', 'Next class'))}<h2>${L(nextCourse.id)}</h2>
   <p>${shortDate(nextCourse)}<br>${tr(schools[nextCourse.id].place)}</p>
   ${more('profile/schedule', t('Προβολή προγράμματος', 'View schedule'))}</div></div>
   <div class="progress-label"><h2>${t('Η πρόοδός μου', 'My progress')}</h2>
   <span>${count ? completed + ' / ' + count : t('Σε αναμονή', 'Pending')}</span></div>
   <progress class="student-progress" value="${completed}" max="${count || 1}" aria-label="${t('Ολοκληρωμένα μαθήματα', 'Lessons completed')}"></progress>
   ${join(student.courses, (c) => `<div class="student-row">${courseName(c)}${accessStatus(c)}</div>`)}
   ${count ? link('profile/library', t('Άνοιγμα υλικού', 'Open materials') + icon('right'), 'btn') : ''}`;
  return `<section class="wrap student-space">
   <div class="student-top"><div>${eye(mark() + ' / eClass')}<h1>${title}</h1></div>
   ${btn('logout', icon('logout') + t('Έξοδος', 'Sign out'), 'text-link')}</div>
   <nav class="tabs" aria-label="${L('profile')}">${join(sections, ([key, symbol, text]) =>
     link('profile' + (key ? '/' + key : ''), icon(symbol) + text, key === area ? 'current' : '').replace(
       '<a ',
       key === area ? '<a aria-current="page" ' : '<a ',
     ),
   )}</nav>
   <div class="student-columns"><div class="student-body">${body}</div>
   <aside>
    <div class="identity"><small>${t('Δοκιμαστικός λογαριασμός', 'Demo account')}</small><strong>${esc(student.email)}</strong><small>${esc(student.code)}</small></div>
    <div class="access-summary">
    <strong>${t('Πρόσβαση στο υλικό', 'Course access')} · ${active.length} / ${student.courses.length}</strong>
    <p>${pending ? t('Περιμένεις έγκριση από τη γραμματεία για το υλικό των τμημάτων που εμφανίζονται κλειδωμένα.', 'The office needs to approve access for the locked courses.') : t('Η γραμματεία έχει ενεργοποιήσει το υλικό όλων των τμημάτων σου.', 'The office has activated the materials for all your courses.')}</p>
    ${btn('officePreview', t('Προσομοίωση γραμματείας', 'Simulate office approval') + icon('right'), 'line')}
    </div>
    <small>${t('Αν ανανεώσεις τη σελίδα, η δοκιμή ξεκινά από την αρχή.', 'Demo preview. Reloading clears all changes.')}</small>
    ${more('contact', t('Επικοινωνία με τη σχολή', 'Contact the academy'))}
   </aside></div>
 </section>`;
}
function shortDate(c) {
  return dateText(c.day) + ' · ' + schools[c.id].time;
}
function courseName(c) {
  return `<div><strong>${L(c.id)}</strong><small>${offerName(c.offer)}</small></div>`;
}
function accessStatus(c) {
  return `<span class="access-state ${c.approved ? 'active' : ''}">${icon(c.approved ? 'tick' : 'lock')}${c.approved ? t('Ενεργό', 'Active') : t('Αναμονή', 'Pending')}</span>`;
}
function officePreview() {
  if (!signedIn) return;
  show(
    bar(t('Γραμματεία · Δοκιμή', 'Office · Demo')) +
      `<div class="sheetbody office-preview">
     ${eye(esc(student.code))}<h3>${t('Δικαιώματα μαθητή', 'Student permissions')}</h3>
     <p>${t('Δοκίμασε τον ρόλο της γραμματείας. Άνοιξε ή κλείσε την πρόσβαση ανά τμήμα και γύρισε στην προβολή του μαθητή.', 'Preview the office role. Grant or revoke access for each course, then return to the student view.')}</p>
     <div id="permissions">${join(student.courses, permissionRow)}</div>
     ${btn('studentLibrary', t('Επιστροφή στο υλικό μου', 'Back to my materials') + icon('right'), 'btn')}
   </div>`,
    'sheet',
  );
}
function permissionRow(c) {
  return `<div class="student-row">${courseName(c)}${btn(
    'access:' + c.id,
    icon(c.approved ? 'tick' : 'plus') + (c.approved ? t('Ανάκληση', 'Revoke') : t('Έγκριση', 'Approve')),
    'chip',
    'aria-pressed="' +
      c.approved +
      '" aria-label="' +
      (c.approved ? t('Ανάκληση', 'Revoke') : t('Έγκριση', 'Approve')) +
      ' · ' +
      L(c.id) +
      '"',
  )}</div>`;
}
function toggleAccess(id) {
  if (!signedIn || !panel.open || !$('#permissions', panel)) return;
  const c = student.courses.find((x) => x.id === id);
  if (!c) return;
  c.approved = !c.approved;
  const button = '[data-act="access:' + id + '"]';
  $(button, panel).closest('.student-row').outerHTML = permissionRow(c);
  $(button, panel).focus({ preventScroll: true });
  content.innerHTML = studentPage();
}
function scheduleTab() {
  return `<h2>${t('Ενάρξεις τμημάτων', 'Course start dates')}</h2><p>${t('Ενδεικτικές ώρες Ελλάδας για τον Ιανουάριο 2027.', 'Sample dates for January 2027, Athens time.')}</p>
 ${join(
   student.courses,
   (c) => `<div class="student-row schedule-row">
 <div><strong>${shortDate(c)}</strong><small>${tr(schools[c.id].place)}</small></div>${courseName(c)}</div>`,
 )}
 <div class="actions">${receipt ? btn('print:plan', t('Πρόγραμμα PDF', 'Timetable PDF'), 'line') + btn('calendar', icon('calendar') + t('Ημερολόγιο', 'Calendar'), 'line') : ''}${officeMap()}</div>`;
}
function studentFile() {
  return receipt
    ? confirmation(true)
    : `<h2>${t('Δείγμα λογαριασμού', 'Sample account')}</h2><p>${t('Μετά τη δοκιμαστική εγγραφή θα βρεις εδώ την αίτηση και το πρόγραμμά σου.', 'After demo enrolment your application and timetable will appear here.')}</p>${btn('cart', L('registration') + icon('right'), 'btn')}`;
}
const studyPrompts = {
  beach: [
    'Χώρισε μια φωτογραφία της ακτής σε ζώνες παρατήρησης. Ποια σημεία κρύβονται από τη θέση του βάθρου; Σημείωσέ τα για συζήτηση με τον εκπαιδευτή.',
    'Divide a beach photo into observation zones. Which areas are out of sight from the tower? Note these for discussion with your instructor.',
  ],
  pool: [
    'Σχεδίασε την κάτοψη της πισίνας του μαθήματος. Σημείωσε πού αλλάζει το βάθος και σε ποια σημεία οι αντανακλάσεις δυσκολεύουν την ορατότητα.',
    'Sketch your training pool. Mark changes in depth and spots where reflections affect visibility.',
  ],
  aid: [
    'Στην αίθουσα εντόπισε τους σταθμούς πρακτικής. Κατάγραψε τον εκπαιδευτικό εξοπλισμό κάθε σταθμού και μία ερώτηση για την επίδειξη.',
    'In the classroom, identify the practice stations. List the training equipment at each station and one question for the demonstration.',
  ],
  boat: [
    'Επίλεξε δύο ναυτικά σήματα από την παρουσίαση. Σχεδίασέ τα και σημείωσε τις διαφορές που θα συζητήσεις με τον εκπαιδευτή στο σκάφος.',
    'Choose two navigation signs from the presentation. Draw them and note differences to discuss with your instructor on the boat.',
  ],
  swim: [
    'Πριν από την προπόνηση, διάλεξε ένα στοιχείο της τεχνικής σου για παρατήρηση. Μετά το μάθημα γράψε τι άλλαξε με την καθοδήγηση του εκπαιδευτή.',
    'Before training choose one part of your technique to observe. After class write down what changed with coaching.',
  ],
};
function courseLibrary(c) {
  const s = schools[c.id];
  const video = { beach: 18, pool: 5, aid: 38, boat: 40, swim: 3 }[c.id];
  const test = { beach: 'testBeach', pool: 'testPool', boat: 'testBoat' }[c.id];
  const done = (i) =>
    btn(
      'complete:' + c.id + ':' + i,
      icon('tick') + (c.done[i] ? t('Ολοκληρώθηκε', 'Completed') : t('Το ολοκλήρωσα', 'Mark complete')),
      'text-link',
      'aria-pressed="' + c.done[i] + '"',
    );
  return `<article class="library-course">
    <div class="student-row">${img(s.img)}${courseName(c)}${accessStatus(c)}</div>
    ${
      c.approved
        ? `<div class="course-items">
      ${fold(
        t('01 / Σημειώσεις μαθήματος', '01 / Class notes'),
        '<p>' +
          tr(s.lesson) +
          '</p><strong>' +
          t('Άσκηση παρατήρησης', 'Observation exercise') +
          '</strong><p>' +
          tr(studyPrompts[c.id]) +
          '</p>' +
          done(0),
        !c.done[0],
      )}
      ${fold('02 / ' + tr(filmNames[video]), '<div class="actions">' + play(video, t('Προβολή βίντεο', 'Watch video')) + done(1) + '</div>', c.done[0] && !c.done[1])}
      <div class="actions"><small>${c.done.filter(Boolean).length} / 2 ${t('ολοκληρωμένα', 'completed')}</small>${test ? more(test) : more('lessons')}</div>
    </div>`
        : ''
    }
   </article>`;
}
function toggleLesson(id, index) {
  const c = student.courses.find((c) => c.id === id);
  if (!signedIn || !c?.approved || ![0, 1].includes(index)) return;
  c.done[index] = !c.done[index];
  const selector = '[data-act="complete:' + id + ':' + index + '"]';
  const article = $(selector).closest('.library-course');
  const open = $$('details', article).map((el) => el.open);
  article.outerHTML = courseLibrary(c);
  const after = $(selector);
  $$('details', after.closest('.library-course')).forEach((el, i) => (el.open = open[i]));
  after.focus({ preventScroll: true });
}
