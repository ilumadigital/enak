// The menu uses a short list. The directory, search and sitemap expose every document.
const policyGroups = [
  [['Σχολή και φοίτηση', 'Training and enrolment'], 'book',
    ['training-terms', 'payment', 'refunds', 'account-terms']],
  [['Προσωπικά δεδομένα', 'Personal data'], 'lock',
    ['privacy', 'student-privacy', 'media-consent', 'cookies']],
  [['Ψηφιακά βιβλία', 'Digital books'], 'document', ['books-terms', 'delivery']],
  [['Εξοπλισμός και eShop', 'Equipment and shop'], 'check',
    ['shop-terms', 'shop-payment', 'shop-delivery', 'shop-returns']],
  [['Εργασία και συνεργασίες', 'Jobs and partnerships'], 'user',
    ['recruitment-privacy', 'quote-terms']],
  [['Δικαιώματα και υποστήριξη', 'Rights and support'], 'calendar',
    ['terms', 'withdrawal', 'complaints', 'accessibility']],
];
const linkedPolicies = {
  'training-terms': ['student-privacy', 'payment', 'refunds', 'media-consent'],
  'student-privacy': ['privacy', 'media-consent', 'account-terms'],
  'terms': ['training-terms', 'shop-terms', 'books-terms', 'privacy'],
  'privacy': ['student-privacy', 'recruitment-privacy', 'cookies', 'media-consent'],
  'refunds': ['withdrawal', 'payment', 'training-terms', 'shop-returns'],
  'withdrawal': ['refunds', 'books-terms', 'shop-returns', 'complaints'],
  'delivery': ['books-terms', 'account-terms', 'shop-delivery'],
  'payment': ['refunds', 'shop-payment', 'books-terms'],
  'shop-returns': ['shop-delivery', 'withdrawal', 'complaints'],
  'books-terms': ['delivery', 'withdrawal', 'privacy'],
  'recruitment-privacy': ['privacy', 'quote-terms'],
};
const policyNumber = n => String(n + 1).padStart(2, '0');
function policySources(id) {
  const d = legalDocs[id];
  const url = en && d.source[1] ? d.source[1] : d.source[0];
  const links = [[url, d.store && id.startsWith('shop-')
    ? t('Αρχικό κείμενο στο enak.gr', 'Original on enak.gr')
    : t('Πηγή στο enak.gr', 'Source on enak.gr')]];
  if (d.store) links.push([d.store, t('Σελίδα του καταστήματος', 'Shop page')]);
  if (id === 'privacy' || id === 'student-privacy')
    links.push(['https://www.dpa.gr/',t('Αρχή Προστασίας Δεδομένων', 'Hellenic Data Protection Authority')]);
  if (id === 'complaints') links.push(['https://www.synigoroskatanaloti.gr/el/ypoboli-anaforas',t('Συνήγορος του Καταναλωτή', 'Greek Consumer Ombudsman')]);
  if (id === 'withdrawal') links.push(['https://eur-lex.europa.eu/legal-content/' + t('EL','EN') + '/TXT/?uri=CELEX%3A02011L0083-20260927',t('Ευρωπαϊκή οδηγία για τα δικαιώματα των καταναλωτών','EU Consumer Rights Directive')]);
  return links;
}
// Related links are not the source text of another policy. Never insert store terms into enrolment.
function originalPolicies(id) {
  if (!['privacy', 'student-privacy', 'shop-terms', 'shop-payment', 'shop-delivery', 'shop-returns'].includes(id)) return [];
  return policySources(id).filter(([url]) => Object.hasOwn(policyOriginals,url) &&
    !(en && url.startsWith('https://shop.enak.gr/')));
}
function policySearchText(id) {
  const doc = legalDocs[id];
  return [L(id), tr(doc.summary), ...doc.sections.flat().map(tr),
    ...originalPolicies(id).map(([url]) => policyOriginals[url])].join(' ');
}
function policyNotice() {
  return `<div class="policy-note">${icon('document')}<div><strong>${t('Προσχέδιο προς έλεγχο','Draft for review')}</strong>
  ${t('Η προεπισκόπηση δεν δέχεται πραγματικές εγγραφές, πληρωμές ή αιτήματα. Για συναλλαγές, έλεγξε τους όρους που σου δίνει η ΕΝΑΚ.', 'This preview does not process applications, payments or requests. Check the terms supplied by ENAK for your transaction.')}</div></div>`;
}
function policyIndex() {
  const search = t('Αναζήτηση σε όλα τα κείμενα','Search all documents');
  return `<div class="policy-index"><div class="policy-mast"><div class="wrap">
    <div>${eye(t('Ελληνική Ναυαγοσωστική Ακαδημία','Hellenic Lifeguard Academy'))}
    <h1>${t('Όροι και πολιτικές','Terms and policies')}</h1>
    <p>${t('Πληροφορίες για την εγγραφή σου, τα δεδομένα σου και τις αγορές σου.', 'Find information about enrolment, your data or a purchase.')}</p>
    <label class="policy-search">${icon('search')}<input id="policy-query" type="search" autocomplete="off" aria-label="${search}" placeholder="${search}"></label></div>
    <svg class="buoy" viewBox="0 0 300 300" fill="none" aria-hidden="true">
      <g transform="rotate(-24 150 150)"><circle cx="150" cy="150" r="127" stroke="#f8eee7" stroke-width="2"/>
      <circle cx="150" cy="150" r="93" stroke="#d42b3b" stroke-width="51"/>
      <circle cx="150" cy="150" r="93" stroke="#fff9f0" stroke-width="51" stroke-dasharray="43 103.084" stroke-dashoffset="21.5"/>
      <circle cx="150" cy="150" r="110" stroke="white" opacity=".35" stroke-width="1.5"/>
      <path d="M142 19h16v16h-16zM142 265h16v16h-16zM19 142v16h16v-16zM265 142v16h16v-16z" fill="#fff9f0"/></g>
      <path d="M112 144q10-8 20 0t20 0t20 0t20 0M112 156q10-8 20 0t20 0t20 0t20 0" stroke="white" stroke-width="3" stroke-linecap="round"/>
    </svg>
  </div></div>
  <div class="wrap pad">${policyNotice()}
  <div class="policy-count" aria-live="polite"></div>
  <div class="policy-groups">${join(policyGroups, ([name, symbol, ids], i) =>
    `<section><div class="policy-band">${icon(symbol)}<span>${policyNumber(i)}</span></div>
      <h2>${tr(name)}</h2>${join(ids,id => link(id,L(id)+icon('right'),'policy-item'))}</section>`)}
  </div><div class="policy-help"><strong>${t('Χρειάζεσαι βοήθεια;', 'Need help?')}</strong>${phone} ${email}</div></div></div>`;
}
function filterPolicies(value) {
  const terms = norm(value).trim().split(/\s+/);
  let count = 0;
  $$('.policy-groups section').forEach((group,i) => {
    const [label,,ids] = policyGroups[i];
    let any = false;
    $$('.policy-item', group).forEach((a,j) => {
      const haystack = norm(tr(label) + ' ' + policySearchText(ids[j]));
      a.hidden = !terms.every(w => haystack.includes(w));
      if (!a.hidden) { any = true; count++; }
    });
    group.hidden = !any;
  });
  $('.policy-count').textContent = !value.trim() ? '' : count
    ? t('Αποτελέσματα', 'Matches') + ' · ' + count
    : t('Δεν βρέθηκε κείμενο. Δοκίμασε άλλη λέξη ή μίλησε με τη γραμματεία.', 'No matches. Try another word or contact the office.');
}
function policyParagraph(line) {
  return esc(line).replace(/info@enak\.gr|210 957 5470|\+30 210 957 5470|www\.dpa\.gr|www\.synigoroskatanaloti\.gr/g,
    s => s.includes('@') ? email : s.startsWith('www.') ? ext('https://' + s + '/',s,'') : phone);
}
function policyPage(id) {
  const doc = legalDocs[id];
  const [group,,ids] = policyGroups.find(g => g[2].includes(id));
  const sources = policySources(id);
  const originals = originalPolicies(id);
  const sections = doc.sections.map(([h,b])=>[tr(h),tr(b),false]);
  for (const [url, title] of originals) sections.unshift([title,policyOriginals[url],true]);
  const related = linkedPolicies[id] || ids.filter(k=>k!==id);
  const nav = t('Σε αυτή τη σελίδα','On this page');
  return `<div class="policy-page wrap pad">
    <div class="policy-top">${link('legal',icon('back') + L('legal'))}${btn('policyPrint',icon('document')+t('Εκτύπωση / PDF','Print / PDF'))}</div>
    <div class="policy-heading">${eye(tr(group))}<h1>${L(id)}</h1><p>${tr(doc.summary)}</p></div>
    <div class="policy-layout">
    <aside>${btn('policyToggle', nav + icon('down'), 'policy-toggle','aria-controls="policy-toc" aria-expanded="false"')}
    <div id="policy-toc"><nav aria-label="${nav}"><h2>${nav}</h2>
      ${join(sections,([heading],i)=>btn('policySection:' + i, '<span>'+policyNumber(i)+'</span>'+esc(heading)))}
    </nav><div class="policy-sources"><h2>${t('Πηγές και σύνδεσμοι','Sources and links')}</h2>
    ${join(sources,([url,title])=>ext(url,title+icon('right'),'policy-external'))}</div></div></aside>
    <article>${policyNotice()}
    ${join(sections,([heading,body,original],i)=>`<section id="policy-${i}" tabindex="-1">
    ${original?eye(t('Πρωτότυπο κείμενο','Original text')):i===originals.length&&originals.length?eye(t('Επεξηγήσεις','Explanatory notes')):''}
    <h2><span>${policyNumber(i)}</span>${esc(heading)}</h2>
    ${original?'<div class="original-body">'+esc(body)+'</div>':'<p>'+policyParagraph(body)+'</p>'}
    ${id==='withdrawal' && i===sections.length-1 ? btn('downloadNotice',t('Αποθήκευση υποδείγματος (.txt)','Save sample notice (.txt)'),'line'):''}</section>`)}
    <div class="policy-related"><h2>${t('Σχετικά κείμενα','Related documents')}</h2>
    ${join(related,k=>link(k,L(k)+icon('right'),'policy-item'))}${link('legal', L('legal')+icon('right'),'policy-item')}</div>
    </article></div></div>`;
}
function policyAction(action, n) {
  if (!Object.hasOwn(legalDocs,page)) return;
  if (action === 'policyToggle') {
    const toggle = document.querySelector('.policy-toggle');
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  } else if (action === 'policySection') {
    const target = document.getElementById('policy-' + n);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
  } else if (action === 'policyPrint') {
    window.print();
  } else if (action === 'downloadNotice' && page === 'withdrawal') {
    const [heading,body] = legalDocs.withdrawal.sections.at(-1);
    const file = new Blob(['\ufeff',tr(heading),'\n\n',tr(body).replaceAll(']. ','].\n')], {type:'text/plain;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'ENAK-withdrawal-' + (en ? 'en':'el') + '.txt';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
}
// Forms open a new tab so the browser retains form state, focus and attached file selection.
function policyLinks(ids, separate = false) {
  return '<span class="policy-links">'+join(ids,id=>separate
    ? `<a rel="noopener noreferrer" target="_blank" href="#/${en?'en/':''}${id}">${L(id)}${icon('right')}</a>`
    : link(id))+'</span>';
}
function formPolicy(id) {
  const job = ['jobsBeach','jobsPool','teach','hiring','status'].includes(id);
  const survey = ['evaluation','survey'].includes(id);
  const copy = job ? (id==='hiring'
    ? t('Συμπλήρωσε το στάδιο πρόσληψης μόνο μετά από πρόσκληση.', 'Complete onboarding only if invited.')
    : t('Η αίτηση αφορά τη θέση που επέλεξες. Μην επισυνάψεις φορολογικά, ιατρικά ή τραπεζικά στοιχεία.', 'This application is for your chosen role. Omit tax, medical and banking details.'))
    : survey ? t('Απόφυγε ονόματα τρίτων στα σχόλια της αξιολόγησης.', 'Leave other people’s names out of your feedback.')
    : id==='quote' ? t('Δώσε μόνο επαγγελματικά στοιχεία επικοινωνίας. Η εκδήλωση ενδιαφέροντος δεν αποτελεί ανάθεση.', 'Use business contact details only. Requesting a quote does not engage our services.')
    : t('Η γραμματεία χρησιμοποιεί τα στοιχεία επικοινωνίας για να απαντήσει στο ερώτημά σου.', 'The office uses your contact details to respond to your question.');
  const ids = job?['recruitment-privacy','privacy']:survey?['account-terms','privacy']:id==='quote'?['quote-terms','privacy']:['privacy'];
  return `<div class="policy-form">${copy}${policyLinks(ids,true)}</div>`;
}
