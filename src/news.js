// Native CMS articles take priority over the public archive.
const newsCategories = ['events', 'training', 'features', 'tips'];
const stories = `0|90|Ποιες παραλίες θα έχουν κάλυψη το 2027;|Beach patrols in 2027
1|49|Πώς διαλέγεις σχολή ναυαγοσωστικής|Choosing a lifeguard school
3|59|Πριν ανοίξει η πισίνα του ξενοδοχείου|Getting a hotel pool ready
0|94|Ανανέωση άδειας για τη σεζόν 2027|Renewing a licence for 2027
3|42|Μετά από ένα περιστατικό στο νερό|After an incident in the water
1|62|Η προσέγγιση και η ρυμούλκηση στην πράξη|Approach and towing in training
2|80|Ο χειμερινός σχεδιασμός μιας καλοκαιρινής σεζόν|Planning summer in winter
1|65|Προετοιμασία για το πρώτο μάθημα|Preparing for your first class
3|48|Χειμερινή κολύμβηση και κρύο νερό|Cold-water swimming
3|89|Πότε ένας κολυμβητής κινδυνεύει;|Recognising a swimmer in distress
1|76|Νέα τεστ για ακτή, πισίνα και ταχύπλοο|Updated practice tests
2|94|Ο ναυαγοσώστης στον τουρισμό|Lifeguards in tourism
3|41|Ασφάλεια για οικογένειες και ξενοδοχεία|Family and hotel water safety
1|40|Το πρώτο βήμα για να γίνεις ναυαγοσώστης|Your first step into lifeguarding
0|59|Προσλήψεις σε πισίνες στο Λας Βέγκας|Las Vegas pool recruitment
0|48|Περιστατικό διάσωσης στη Lorne Beach|A rescue at Lorne Beach
0|52|Η έκκληση του NSRI για τα σωσίβια|The NSRI appeal for rescue buoys
2|46|Καρχαρίες και βιοποικιλότητα|Sharks and biodiversity
2|80|Οι αστερίες στις ακτές του Μέιν|Sea stars off Maine
2|46|Τι βοηθά τους υφάλους να επιβιώσουν;|What helps coral reefs survive?
2|87|Η θαλάσσια ζωή στο λιμάνι Βικτώρια|Marine life in Victoria Harbour
3|80|Παρατήρηση θαλάσσιων θηλαστικών|Observing marine mammals
0|46|Επιχείρηση διάσωσης στο Χαϊνάν|A rescue off Hainan
2|87|Τα ναυάγια ως θαλάσσια οικοσυστήματα|Shipwrecks as ecosystems
0|46|Παρακολούθηση τιμών στην ακτοπλοΐα|Tracking ferry fares
0|118|Ανακοίνωση για τη βύθιση ιστιοφόρου|An announcement on a sunken yacht
2|46|Ο Άγιος Νικόλαος και οι ναυτικοί|Saint Nicholas and seafarers
2|87|Η στελέχωση του ελληνικού στόλου|Crewing the Greek fleet
0|80|Ακτοπλοϊκές συνδέσεις στα Δωδεκάνησα|Ferry links in the Dodecanese
0|118|Ναυάγιο στα ανοιχτά της Λέσβου|Shipwreck off Lesvos
0|46|Η μεταφορά οχημάτων με πλοίο|Vehicles on ferries
0|80|Οι αλλαγές στις άγονες γραμμές|Changes to remote ferry routes
0|118|Ο απόπλους του Αχαιού στην κακοκαιρία|The Achaios in rough weather
0|87|Αναβάθμιση τουριστικών λιμένων|Upgrading marinas
2|46|Μικροπλαστικά στο υδάτινο περιβάλλον|Microplastics in aquatic habitats
0|40|Η Ελένη Σταματοπούλου στην Τήνο|Eleni Stamatopoulou on Tinos
3|48|Ο κίνδυνος στα ρηχά|Risk in shallow water
0|94|Θέσεις εργασίας στη ναυαγοσωστική|Lifeguard recruitment
2|90|Ακτές χωρίς επιτήρηση|Beaches without patrols
1|76|Η αναζωογόνηση στα χρόνια της πανδημίας|Resuscitation during the pandemic
0|91|Δημοτική κάλυψη και νομοθεσία|Municipal patrols and legislation
2|89|Τα περιστατικά κάθε καλοκαιριού|A look at summer incidents
2|49|Γυναίκες στη ναυαγοσωστική|Women in lifesaving
0|89|Η Νάντια Αλεξίου στο Καβούρι|Nadia Alexiou at Kavouri
2|116|Οι άνθρωποι με τα κόκκινα|The people in red
0|59|Το πλαίσιο για τις πισίνες το 2022|Pool regulations in 2022`
  .split('\n')
  .map((line, i) => {
    const [cat, pic, el, eng] = line.split('|');
    return {
      cat: newsCategories[cat],
      pic: +pic,
      name: [el, eng],
      date: archive[i][0],
      url: 'https://enak.gr/' + archive[i][1],
    };
  });
function newsGrid(ids,prefix='') {
  return (
    '<div class="cards">' + prefix +
    join(ids, (i) => {
      const s = stories[i];
      if (!s) return '';
      return link(
        storyPath(s,i),
        img(s.pic) + `<small>${L(s.cat)}　 /　${s.date}</small><h3>${esc(tr(s.name))}</h3>`,
        'story',
      );
    }) +
    '</div>'
  );
}
function postPage(i) {
  const s = stories[i];
  if (!s) return missing();
  const leads = [
    [
      'Πριν από κάθε θερινή περίοδο, οι τοπικές αποφάσεις για τις πολυσύχναστες ακτές επηρεάζουν την οργάνωση της επιτήρησης. Για τον δήμο, ο σχεδιασμός ξεκινά από τα σημεία κάλυψης, τις βάρδιες και τον εξοπλισμό κάθε πόστου.',
      'Local beach classifications shape summer patrols. For municipalities, planning begins with stations, shifts and equipment.',
    ],
    [
      'Ζήτησε να δεις πού θα κάνεις πρακτική, ποιος θα σε εκπαιδεύσει και τι περιλαμβάνουν τα δίδακτρα. Έλεγξε χωριστά ποιον τίτλο αποκτάς και ποιες εξετάσεις ακολουθούν.',
      'Ask where you will practise, who will teach you and which fees are included. Check the qualification and exam process separately.',
    ],
    [
      'Η ομάδα ενός ξενοδοχείου χρειάζεται κοινή εικόνα για το πόστο, τον εξοπλισμό και το πρόγραμμα επιτήρησης. Ο οδηγός της Ακαδημίας συγκεντρώνει τα σημεία ελέγχου πριν υποδεχτεί η πισίνα τους πρώτους επισκέπτες.',
      'A hotel team needs a shared plan for the station, equipment and patrol schedule. The academy guide covers pre-opening checks.',
    ],
    [
      'Με σημείο εκκίνησης τη λήξη της άδειας, οργάνωσε την επικοινωνία με τη γραμματεία και δες ποια δικαιολογητικά αφορούν τη δική σου διαδρομή.',
      'Start with your expiry date, check the relevant documents and allow time to speak with student services.',
    ],
  ];
  const related = ['announcements', 'schools', 'world', 'lessons'][newsCategories.indexOf(s.cat)];
  return (
    cover(L(s.cat), tr(s.name), s.pic, s.date) +
    `<article class="wrap reading pad"><div><p class="lead">${tr(leads[i] || archiveLeads[i - 4])}</p>
 <div class="archive-body" data-story="${i}">${t('Φόρτωση άρθρου…','Loading article…')}</div></div>${rowLinks([s.cat, related, 'news'])}</article><section class="wrap pad">${head(mark(), t('Διάβασε επίσης', 'More stories'))}${newsGrid([1, 2, 3].map((n) => (i + n) % stories.length))}</section>`
  );
}
const firstInstructor = 3;
function personImage(i, alt = '') {
  return img(portraits[i], alt, i >= firstInstructor ? 'instructor-photo' : '', i < firstInstructor);
}
function teamGrid(ids) {
  return (
    '<div class="people">' +
    join(ids, (i) => {
      let p = people[i];
      return btn(
        'person:' + i,
        personImage(i, p[+en]) +
          '<strong>' +
          p[+en] +
          '</strong><small>' +
          p[2 + Number(en)] +
          '</small>',
        'person',
      );
    }) +
    '</div>'
  );
}
function person(i) {
  const p = people[i];
  const related = {
    0: ['history'],
    1: ['contact'],
    2: ['schools'],
    3: ['beach', 'pool'],
    4: ['aid'],
    5: ['aid'],
    6: ['schools'],
    7: ['aid'],
    8: ['boat'],
    9: ['schools'],
    10: ['beach', 'pool'],
    11: ['beach', 'pool'],
  }[i];
  show(
    bar(L('team')) +
      `<div class="sheetbody profile">${personImage(i, p[+en])}<h2>${p[+en]}</h2><p>${p[2 + Number(en)]}</p>${rowLinks(related)}</div>`,
  );
}
function teamPage() {
  return (
    pageTitle(L('team'), mark()) +
    `<div class="wrap pad">${join(
      [
        [[0], t('Διοίκηση', 'Management')],
        [[1, 2], t('Διοικητική υποστήριξη', 'Office')],
        [[3, 4, 5, 6, 7, 8, 9, 10, 11], t('Εκπαιδευτές', 'Instructors')],
      ],
      ([ids, heading]) => '<section class="staff"><h3>' + heading + '</h3>' + teamGrid(ids) + '</section>',
    )}${more('teach')}</div>`
  );
}
let lightIds = [];
function galleryGrid() {
  lightIds = albumIds.flatMap((ids, i) => (filter === 'all' || +filter === i ? ids : []));
  return (
    '<div class="photos">' +
    join(lightIds, (n, i) =>
      btn(
        'photo:' + i,
        img(n, tr(albums[albumIds.findIndex((a) => a.includes(n))]) + ' · ' + (i + 1), '', i < 6),
      ),
    ) +
    '</div>'
  );
}
function photoView(i) {
  const n = lightIds[i],
    l = lightIds.length;
  show(
    bar(tr(albums[albumIds.findIndex((a) => a.includes(n))]) + '　' + (i + 1) + ' / ' + l) +
      `<div class="light">${btn('photo:' + ((i + l - 1) % l), icon('prev'), 'round', 'aria-label="' + t('Προηγούμενη', 'Previous') + '"')}${img(n, L('gallery'), '', true)}${btn('photo:' + ((i + 1) % l), icon('next'), 'round', 'aria-label="' + t('Επόμενη', 'Next') + '"')}</div>`,
    'cinema',
  );
  panel.dataset.photo = i;
}
const posters = [
  49, 99, 90, 112, 89, 65, 75, 73, 81, 50, 62, 94, 82, 86, 78, 91, 95, 87, 44, 40, 52, 59, 45, 48, 57, 116,
  83, 113, 98, 93, 60, 67, 92, 104, 96, 47, 51, 105, 76, 66, 86,
];
function filmView(i, load = false) {
  const id = filmIds[i];
  const url = 'https://www.youtube.com/watch?v=' + id;
  show(
    bar(tr(filmNames[i])) +
      `<div class="screen">${
        load
          ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&cc_load_policy=1" title="${esc(tr(filmNames[i]))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
          : img(posters[i], '', 'background', true) +
            '<div>' +
            btn('stream:' + i, '<i class="play"></i>' + t('Αναπαραγωγή', 'Play'), 'film') +
            '<p>' +
            t(
              'Με την επιλογή σου φορτώνεται ο εξωτερικός player του YouTube.',
              'Play to load the external YouTube player.',
            ) +
            '</p></div>'
      }</div>${ext(url, t('Άνοιγμα στο YouTube', 'Open in YouTube'))}`,
    'cinema',
  );
  delete panel.dataset.photo;
}
const matches = (s) => norm(s).includes(norm(searchTerm));
function mediaGrid() {
  if (page === 'gallery') return galleryGrid();
  if (['videos', 'lessons'].includes(page)) {
    const entries = filmNames
      .map((x, i) => i)
      .filter((i) => (filter === 'all' || +filter === filmGroup(i)) && matches(tr(filmNames[i])));
    return entries.length
      ? '<div class="cards">' +
          join(entries, (i) =>
            btn(
              'film:' + i,
              '<div class="clip">' +
                img(posters[i]).replace(
                  'src="',
                  'style="object-position:' + ((i % 5) * 20 + 10) + '% center" src="',
                ) +
                '<i class="play"></i></div><small>' +
                tr(filmGroups[filmGroup(i)]) +
                '</small><h3>' +
                tr(filmNames[i]) +
                '</h3>',
              'story',
            ),
          ) +
          '</div>'
      : noResult();
  }
  const ids = stories
    .map((_, i) => i)
    .filter((i) => (filter === 'all' || filter === stories[i].cat) && matches([tr(stories[i].name),stories[i].tags,stories[i].excerpt].join(' ')));
  const latest=editionCards();
  return ids.length||latest ? newsGrid(ids,latest) : noResult();
}
function noResult() {
  return '<p>' + t('Δεν βρέθηκε αποτέλεσμα. Δοκίμασε άλλη λέξη.', 'No results. Try another word.') + '</p>';
}
function searchBox() {
  return `<label class="searchbox">${icon('search')}<input type="search" aria-label="${L('search')}" placeholder="${L('search')}" id="query" value="${esc(searchTerm)}"></label>`;
}
function mediaPage() {
  let list = page === 'gallery' ? albums : ['videos', 'lessons'].includes(page) ? filmGroups : null;
  if (page === 'lessons') filter = '6';
  if (newsCategories.includes(page)) filter = page;
  return (
    pageTitle(L(page), mark()) +
    `<section class="wrap pad">${page === 'gallery' ? '' : searchBox()}${list ? chips(['all', ...list.keys()], (i) => tr(list[i])) : chips(['all', ...newsCategories])}<div id="filtered">${mediaGrid()}</div></section>`
  );
}

// Short bilingual introductions to the linked archive, not syndicated article bodies.
const archiveLeads =
  `Ο όρος «δευτερογενής πνιγμός» εμφανίζεται συχνά σε συζητήσεις γονέων. Η Ακαδημία εξετάζει τη χρήση του όρου και όσα προβληματίζουν μια οικογένεια μετά από ένα περιστατικό.|Parents often ask about the term “secondary drowning”. The academy looks at the terminology and families’ concerns after an incident.
Πώς φτάνει ο ναυαγοσώστης στον κολυμβητή και πώς επιστρέφουν μαζί στην ακτή; Το άρθρο παρακολουθεί τη σειρά των ασκήσεων που διδάσκονται στην πρακτική.|From the approach to the return to shore, follow the sequence of exercises taught in practical training.
Για τις επιχειρήσεις ο σχεδιασμός αρχίζει με τη στελέχωση. Για τους ναυαγοσώστες ξεκινά με την εκπαίδευση και τον έλεγχο των ημερομηνιών των τίτλων τους.|Employers plan staffing while lifeguards review training needs and check qualification dates ahead of the season.
Από την πρώτη επικοινωνία με τη σχολή μέχρι την πρώτη βουτιά, επτά σημεία βοηθούν τον υποψήφιο να οργανώσει τον χρόνο και τον εξοπλισμό του.|Seven points help applicants organise their time and equipment before the first session in the water.
Τι αλλάζει όταν πέφτει η θερμοκρασία της θάλασσας; Το άρθρο συγκεντρώνει τις ερωτήσεις των κολυμβητών που συνεχίζουν και τον χειμώνα.|What changes as the sea cools? A look at common questions from year-round swimmers.
Η εκπαίδευση στην παρατήρηση ξεκινά από τη συμπεριφορά των λουομένων. Το κείμενο περιγράφει το αντικείμενο της επιτήρησης στο νερό.|An introduction to observation on duty and the swimmer behaviour lifeguards study in training.
Η συλλογή των τεστ χωρίζεται σε ακτή, πισίνα και χειρισμό ταχυπλόου. Βρες την ενότητα του πτυχίου που σε ενδιαφέρει.|The practice library covers beach, pool and powerboat exams. Find the section for your course.
Μια ματιά στην καθημερινότητα των ομάδων που εργάζονται στις πισίνες ξενοδοχείων και στις οργανωμένες ακτές της Ελλάδας.|A look at the day-to-day work of teams at hotel pools and organised beaches across Greece.
Μια οικογένεια και μια ξενοδοχειακή μονάδα βλέπουν τον ίδιο χώρο από διαφορετική θέση. Η ΕΝΑΚ συγκεντρώνει θέματα που αφορούν και τις δύο πλευρές.|Guests and hotel staff see the same pool from different perspectives. The article explores safety topics shared by both.
Ο οδηγός συγκρίνει τις δύο βασικές σχολές, τα στάδια της εκπαίδευσης και τα ερωτήματα που πρέπει να απαντήσει ένας υποψήφιος πριν επιλέξει.|A guide to the two main courses, their training stages and the questions applicants ask before choosing.
Από την άλλη πλευρά του Ατλαντικού, το ρεπορτάζ καταγράφει τον σχεδιασμό των ξενοδοχειακών συγκροτημάτων του Strip για τη στελέχωση των πισινών τους.|A report on how Las Vegas Strip resorts planned recruitment for their pool teams.
Το διεθνές αρχείο παρακολουθεί την επιχείρηση διάσωσης ενός παιδιού στην ακτή Lorne της Αυστραλίας.|The international archive reports on a child’s rescue at Lorne Beach in Australia.
Το νοτιοαφρικανικό ινστιτούτο διάσωσης στρέφει την προσοχή στα σωσίβια δημόσιας χρήσης που λείπουν από τις θέσεις τους.|South Africa’s rescue institute draws attention to missing public rescue buoys.
Πώς συνδέεται η παρουσία των καρχαριών με τη ζωή άλλων ειδών; Ένα θέμα για τις ισορροπίες στο θαλάσσιο περιβάλλον.|How does the presence of sharks relate to other species? A feature on the balance of marine ecosystems.
Στις ακτές του Μέιν, οι πληθυσμοί των αστεριών έγιναν αντικείμενο παρατήρησης μετά τις αλλαγές που κατέγραψαν οι ερευνητές.|Researchers follow changes in sea star populations along the coastline of Maine.
Η έρευνα στον Μεγάλο Κοραλλιογενή Ύφαλο αναζητά τι διαφοροποιεί τα κοράλλια που αντέχουν στις περιβαλλοντικές μεταβολές.|A look at research into what sets resilient corals apart on the Great Barrier Reef.
Το λιμάνι Βικτώρια του Χονγκ Κονγκ γίνεται σημείο παρατήρησης της επιστροφής της θαλάσσιας ζωής δίπλα στην πόλη.|Hong Kong’s Victoria Harbour offers a glimpse of marine life returning alongside a busy city.
Το άρθρο εξετάζει τι σημαίνει για τα θαλάσσια θηλαστικά η προσέγγιση ανθρώπων που θέλουν να τα φωτογραφίσουν ή να τα παρατηρήσουν.|What do close encounters with photographers and observers mean for marine mammals?
Στις ακτές της Κίνας, η επιχείρηση για ένα μαυροδέλφινο φέρνει στο προσκήνιο τη διάσωση θαλάσσιων ζώων.|A pilot whale rescue off China’s coast puts marine animal rescue in focus.
Εκτός από την ιστορία ενός πλοίου, ένα ναυάγιο φιλοξενεί και θαλάσσια ζωή. Η έρευνα εξετάζει τους οργανισμούς που συγκεντρώνονται στα συντρίμμια.|Beyond maritime history, wrecks provide a setting for research into the organisms living on submerged structures.
Το δημοσίευμα του Ιανουαρίου 2024 παρουσιάζει την τότε πρόταση για καταγραφή και σύγκριση των τιμών των ακτοπλοϊκών εισιτηρίων.|A January 2024 archive report on a proposal to track and compare ferry ticket prices.
Το ρεπορτάζ μεταφέρει την ενημέρωση του Υπουργείου Ναυτιλίας για το περιστατικό με ιστιοφόρο και την κινητοποίηση των αρχών.|The report covers the shipping ministry’s account of a sailing accident and the response by the authorities.
Μια ιστορία από τη ναυτική παράδοση για τον δεσμό του Αγίου Νικολάου με τους ανθρώπους της θάλασσας.|Maritime tradition and the enduring link between Saint Nicholas and seafarers.
Η διαθεσιμότητα Ελλήνων ναυτικών και οι ανάγκες πληρωμάτων στα πλοία ελληνικών συμφερόντων απασχολούν το ναυτιλιακό ρεπορτάζ.|The shipping desk examines crew needs on Greek-owned vessels and the supply of Greek seafarers.
Η τοπική αυτοδιοίκηση μιλά για τις επιπτώσεις που είχε η διακοπή δρομολογίων στην καθημερινότητα δύο νησιών.|Local officials describe how interrupted ferry services affected daily life on two islands.
Το αρχείο αποτυπώνει τις πρώτες πληροφορίες για το φορτηγό πλοίο και την κινητοποίηση των πληρωμάτων νοτιοδυτικά της Λέσβου.|An early account of the cargo ship incident and rescue response southwest of Lesvos.
Το ρεπορτάζ καταγράφει τον διάλογο του 2023 για τη μεταφορά ηλεκτρικών, υβριδικών και ασυνόδευτων οχημάτων με πλοία.|A historical account of the 2023 debate around electric, hybrid and unaccompanied vehicles on ferries.
Οι όροι του διαγωνισμού για την εξυπηρέτηση απομακρυσμένων νησιών και οι αλλαγές που συζητήθηκαν τον Νοέμβριο του 2023.|The November 2023 discussion about tender conditions for ferry connections to remote islands.
Η πλοιοκτήτρια εταιρεία εξηγεί τις συνθήκες που αντιμετώπισε το πλήρωμα στην Αίγινα κατά τη διάρκεια έντονης κακοκαιρίας.|The operator describes conditions faced by the crew at Aegina in severe weather.
Η συζήτηση για την αναβάθμιση των υποδομών ελλιμενισμού μέσα από τις ανακοινώσεις του Νοεμβρίου 2023.|Plans for improvements to marina infrastructure as announced in November 2023.
Η παρουσία μικροπλαστικών σε υδρόβια είδη στο επίκεντρο μιας έρευνας για την περιβαλλοντική ρύπανση.|A study of microplastics in aquatic species brings water pollution into focus.
Μια συνάντηση στην Τήνο με την Ελένη Σταματοπούλου και τους ανθρώπους που επιτηρούν τις παραλίες του νησιού.|A meeting on Tinos with Eleni Stamatopoulou and the people patrolling the island’s beaches.
Ένα ερώτημα για την αίσθηση ασφάλειας που δημιουργεί η μικρή απόσταση από την ακτή και τον ρόλο της πρόληψης.|A feature on perceptions of safety near the shore and the role of prevention.
Η αγορά εργασίας για ναυαγοσώστες όπως καταγράφηκε στην αρχή της περιόδου του 2022. Για σημερινό ενδιαφέρον, άνοιξε την ενότητα καριέρας.|A snapshot of lifeguard recruitment at the start of the 2022 season. For current enquiries, visit Careers.
Η εικόνα της ναυαγοσωστικής κάλυψης στις αρχές του καλοκαιριού του 2022 και οι ανάγκες στελέχωσης των παραλιών.|An archive report on patrol availability and staffing needs in early summer 2022.
Ιστορική καταγραφή του προβληματισμού για την αναζωογόνηση κατά την πανδημία. Για σύγχρονη εκπαίδευση συμβουλεύσου τη σχολή Πρώτων Βοηθειών.|An archive feature about resuscitation during the pandemic. Visit the First Aid course for current training.
Το άρθρο της περιόδου καταγράφει ερωτήματα σχετικά με την οργάνωση της επιτήρησης από τις δημοτικές αρχές.|The report raises questions about how local authorities organised beach patrols that season.
Μια αναδρομή στη δημόσια συζήτηση για τα θαλάσσια ατυχήματα και την πρόληψη στην Ελλάδα.|A look back at the public conversation around water incidents and prevention in Greece.
Αφιέρωμα στις γυναίκες που αναλαμβάνουν βάρδιες στην ακτή και στις εμπειρίες τους μέσα στην ομάδα.|A feature on women patrolling the coast and their experiences as part of a lifeguard team.
Από το αστυνομικό ρεπορτάζ στο ναυαγοσωστικό πόστο, η ιστορία της Νάντιας Αλεξίου στην παραλία του Καβουρίου.|From reporting to beach patrol, the story of Nadia Alexiou at Kavouri.
Μια ματιά στα πρόσωπα πίσω από την κόκκινη στολή και στο έργο τους στις ελληνικές παραλίες.|Meet the people behind the red uniform and learn about their work on Greek beaches.
Το άρθρο παρουσιάζει τις αλλαγές που απασχόλησαν τη σχολή στις αρχές του 2022. Για τη σημερινή διαδικασία επικοινώνησε με τη γραμματεία.|This article records the changes discussed in early 2022. Contact the office about current requirements.`
    .split('\n')
    .map((s) => s.split('|'));
