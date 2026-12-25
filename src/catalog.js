// Fees in cents and indicative intakes. No live inventory, billing or personal data store.
let en = false;
const t = (el, english) => (en ? english : el);
const tr = (x) => (Array.isArray(x) ? t(...x) : x);
const title = () => t('Ελληνική Ναυαγοσωστική Ακαδημία', 'Hellenic Lifeguard Academy');
const mark = () => t('ΕΝΑΚ', 'HLAC');
const demo = () =>
  t('Ενδεικτικές τιμές και τμήματα · Δοκιμαστική εγγραφή', 'Sample prices and dates · Demo enrolment');
const money = (n) =>
  new Intl.NumberFormat(en ? 'en-IE' : 'el-GR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
const labels = {
  home: ['Αρχική', 'Home'],
  schools: ['Σχολές', 'Courses'],
  classes: ['Τμήματα', 'Classes'],
  compare: ['Ακτή ή πισίνα;', 'Beach or pool?'],
  beach: ['Ναυαγοσώστης Ακτής', 'Beach Lifeguard'],
  pool: ['Ναυαγοσώστης Πισίνας', 'Pool Lifeguard'],
  aid: ['Πρώτες Βοήθειες', 'First Aid'],
  boat: ['Χειριστής Ταχυπλόου', 'Powerboat Operator'],
  swim: ['Μαθήματα Κολύμβησης', 'Swimming Lessons'],
  academy: ['Η Ακαδημία', 'The Academy'],
  history: ['Η ιστορία μας', 'Our history'],
  team: ['Η ομάδα μας', 'Our team'],
  rescue: 'ENAK Rescue Team',
  world: ['Παγκόσμια ναυαγοσωστική', 'Lifesaving worldwide'],
  certificates: ['Πιστοποιήσεις', 'Certifications'],
  facilities: ['Εγκαταστάσεις & στόλος', 'Facilities & fleet'],
  services: ['Υπηρεσίες', 'Services'],
  coverage: ['Ναυαγοσωστική κάλυψη', 'Lifeguard services'],
  hotels: ['Ξενοδοχεία', 'Hotels'],
  municipal: ['Δήμοι', 'Municipalities'],
  business: ['Εταιρική εκπαίδευση', 'Workplace first aid'],
  quote: ['Αίτημα προσφοράς', 'Request a quote'],
  office: ['Γραμματεία', 'Student services'],
  registration: ['Εγγραφή', 'Enrol'],
  documents: ['Δικαιολογητικά', 'Documents'],
  shoreDocs: ['Δικαιολογητικά ακτής', 'Beach documents'],
  poolDocs: ['Δικαιολογητικά πισίνας', 'Pool documents'],
  renew: ['Εξετάσεις & ανανεώσεις', 'Exams & renewals'],
  exams: ['Τεστ προετοιμασίας', 'Practice tests'],
  testBeach: ['Τεστ ακτής', 'Beach test'],
  testPool: ['Τεστ πισίνας', 'Pool test'],
  testBoat: ['Τεστ ταχυπλόου', 'Powerboat test'],
  evaluation: ['Αξιολόγηση σχολής', 'Course evaluation'],
  survey: ['Έρευνα ικανοποίησης', 'Student survey'],
  career: ['Καριέρα', 'Careers'],
  jobsBeach: ['Εργασία στην ακτή', 'Beach jobs'],
  jobsPool: ['Εργασία σε πισίνα', 'Pool jobs'],
  teach: ['Γίνε εκπαιδευτής', 'Become an instructor'],
  hiring: ['Αίτηση πρόσληψης', 'Hiring form'],
  status: ['Παρακολούθηση αίτησης', 'Application status'],
  explore: ['Η ΕΝΑΚ σε δράση', 'In action'],
  gallery: ['Φωτογραφίες', 'Photography'],
  videos: ['Βιντεοθήκη', 'Videos'],
  lessons: ['Μικρά μαθήματα', 'Micro-lessons'],
  news: ['Άρθρα', 'Journal'],
  events: ['Νέα & εκδηλώσεις', 'News & events'],
  training: ['Εκπαίδευση', 'Training'],
  features: ['Γενικά άρθρα', 'Features'],
  tips: ['Συμβουλές', 'Advice'],
  eclass: 'eClass',
  books: 'ENAK Books',
  shop: 'eShop',
  profile: ['Φάκελος μαθητή', 'Student file'],
  support: ['Υποστήριξη', 'Support'],
  contact: ['Επικοινωνία', 'Contact'],
  faq: ['Συχνές ερωτήσεις', 'FAQ'],
  sitemap: ['Χάρτης ιστοτόπου', 'Sitemap'],
  search: ['Αναζήτηση', 'Search'],
  terms: ['Όροι χρήσης', 'Terms of use'],
  privacy: ['Απόρρητο', 'Privacy'],
  cookies: 'Cookies',
  refunds: ['Επιστροφές', 'Refunds'],
  payment: ['Τρόποι πληρωμής', 'Payment methods'],
  delivery: ['Παράδοση', 'Delivery'],
  legal: ['Πολιτικές', 'Policies'],
  announcements: ['Ανακοινώσεις', 'Notices'],
  downloads: ['Λήψεις', 'Downloads'],
  login: ['Είσοδος μαθητή', 'Student login'],
  error: ['Σφάλμα σελίδας', 'Page error'],
};
const L = (id) => tr(labels[id] || id);
const groups = {
  schools: ['beach', 'pool', 'aid', 'boat', 'swim', 'classes', 'compare', 'registration'],
  academy: ['history', 'team', 'rescue', 'world', 'certificates', 'facilities'],
  services: ['coverage', 'hotels', 'municipal', 'business', 'quote'],
  office: [
    'registration',
    'documents',
    'shoreDocs',
    'poolDocs',
    'renew',
    'exams',
    'testBeach',
    'testPool',
    'testBoat',
    'evaluation',
    'survey',
  ],
  career: ['jobsBeach', 'jobsPool', 'teach', 'hiring', 'status'],
  explore: ['gallery', 'videos', 'lessons', 'news', 'events', 'training', 'features', 'tips'],
  eclass: ['books', 'shop', 'login', 'profile', 'downloads'],
  support: ['contact', 'faq', 'announcements', 'search', 'sitemap'],
  legal: ['terms', 'privacy', 'cookies', 'refunds', 'payment', 'delivery'],
};
const schools = {
  beach: {
    img: 40,
    more: 49,
    duration: ['3 εβδομάδες', '3 weeks'],
    place: ['Καλλιθέα & ακτή', 'Kallithea & beach'],
    day: 11,
    time: '10:00',
    people: [3, 10, 11],
    film: 18,
    intro: [
      'Για σένα που θέλεις να εργαστείς σε οργανωμένη παραλία. Ξεκινάς στην αίθουσα της Καλλιθέας και συνεχίζεις στο κολυμβητήριο και στη θάλασσα.',
      'Train for work on an organised beach. Start in the Kallithea classroom, then move to the pool and out into open water.',
    ],
    lesson: [
      'Παρατήρηση του πεδίου, αναγνώριση κινδύνου και πρακτική με σωστικό σωλήνα, σανίδα και σκάφος. Δουλεύεις με την ομάδα στην προσέγγιση, τη ρυμούλκηση και την έξοδο στην ακτή.',
      'Practise surveillance and risk assessment. Use a rescue tube, board and boat, then work with your team on approaches, towing and landing.',
    ],
    award: [
      'Εκπαίδευση για το πτυχίο Ακτής και προετοιμασία για τις εξετάσεις του Λιμενικού. Η επαγγελματική άδεια είναι ξεχωριστό στάδιο.',
      'Beach lifeguard training and preparation for the Coast Guard exam. Professional licensing is a separate step.',
    ],
    options: ['coast', 'full', 'coastBoat'],
  },
  pool: {
    img: 59,
    more: 62,
    duration: ['4 ημέρες', '4 days'],
    place: ['Καλλιθέα & πισίνα', 'Kallithea & pool'],
    day: 11,
    time: '16:00',
    people: [3, 10, 11],
    film: 9,
    intro: [
      'Για εργασία σε πισίνα ξενοδοχείου ή τουριστικής μονάδας. Συνδυάζεις τη θεωρία στην Καλλιθέα με πρακτική στο κολυμβητήριο.',
      'For hotel and resort pools. Combine theory in Kallithea with hands-on practice in a swimming pool.',
    ],
    lesson: [
      'Οργάνωση του πόστου, επιτήρηση, χρήση σωστικού εξοπλισμού, ασκήσεις προσέγγισης και εξόδου από το νερό.',
      'Set up a station, practise surveillance, work with rescue equipment and rehearse approaches and pool exits.',
    ],
    award: [
      'Προετοιμασία για την εξέταση και το πτυχίο ναυαγοσώστη πισίνας. Στο σύνολο περιλαμβάνονται εξέταστρα 50 €.',
      'Prepare for the pool lifeguard examination and qualification. The total includes a €50 examination fee.',
    ],
    options: ['poolOnly', 'poolAid', 'full'],
  },
  aid: {
    img: 76,
    more: 42,
    duration: ['7 ώρες', '7 hours'],
    place: ['Καλλιθέα', 'Kallithea'],
    day: 12,
    time: '10:00',
    people: [4, 5, 7],
    film: 38,
    intro: [
      'Για ιδιώτες, γονείς και επαγγελματίες που θέλουν να εξασκηθούν σε πραγματικά σενάρια με εκπαιδευτή.',
      'For individuals, parents and professionals who want to rehearse real situations with an instructor.',
    ],
    lesson: [
      'Σταθμοί πρακτικής με προπλάσματα και εκπαιδευτικό απινιδωτή. Η ύλη περιλαμβάνει ΚΑΡΠΑ, πνιγμονή, τραυματισμούς και αιμορραγίες.',
      'Practical stations with manikins and a training defibrillator. Topics include CPR, choking, injuries and bleeding.',
    ],
    award: [
      'Διάλεξε ελληνικό πιστοποιητικό ΕΝΑΚ, διεθνές EFR, συνδυασμό των δύο ή την ειδίκευση Care for Children.',
      'Choose the Greek ENAK certificate, international EFR, both certificates or Care for Children.',
    ],
    options: ['greek', 'efr', 'double', 'children', 'poolAid', 'full'],
  },
  boat: {
    img: 43,
    more: 80,
    duration: ['Θεωρία & πρακτική', 'Theory & practice'],
    place: ['Αττική', 'Attica'],
    day: 13,
    time: '11:00',
    people: [8],
    film: 13,
    intro: [
      'Για υποψήφιους χειριστές που θέλουν να μάθουν το σκάφος στη στεριά και στο νερό. Συνδυάζεται με τη σχολή Ακτής.',
      'For aspiring operators who want to learn on shore and afloat. Also available with the beach course.',
    ],
    lesson: [
      'Μελέτη ναυτικών σημάτων, εξοπλισμού και χειρισμών. Πρακτική στο σκάφος και εξοικείωση με τη διαδικασία εξέτασης.',
      'Study navigation signs, equipment and manoeuvres. Practise on board and get to know the exam format.',
    ],
    award: [
      'Προετοιμασία υποψήφιου χειριστή. Η συνεργαζόμενη σχολή επιβεβαιώνει ώρες και κόστος πριν από την εγγραφή.',
      'Operator exam preparation. The partner school confirms hours and costs before enrolment.',
    ],
    options: ['boatOnly', 'coastBoat'],
  },
  swim: {
    img: 41,
    more: 64,
    duration: ['Ανά συνάντηση', 'Per session'],
    place: ['Κολυμβητήριο', 'Swimming pool'],
    day: 14,
    time: '17:00',
    people: [4, 10, 11],
    film: 5,
    intro: [
      'Για ενήλικες που θέλουν να αποκτήσουν άνεση στο νερό, να βελτιώσουν την τεχνική τους ή να προετοιμαστούν για εξετάσεις.',
      'For adults looking to feel comfortable in water, improve technique or prepare for swimming tests.',
    ],
    lesson: [
      'Η πρώτη αξιολόγηση στο νερό καθορίζει τον στόχο. Στη συνέχεια δουλεύεις με εκπαιδευτή στην αναπνοή, την κίνηση και την αντοχή.',
      'An initial assessment in the water sets your goal. Work with an instructor on breathing, movement and endurance.',
    ],
    award: [
      'Ατομικό πλάνο προπόνησης με ρυθμό που προσαρμόζεται στο επίπεδό σου.',
      'An individual training plan adapted to your current level.',
    ],
    options: ['start', 'tech', 'prep'],
  },
};
const schoolIds = Object.keys(schools);
const offers = {
  coast: [['Πτυχίο Ακτής', 'Beach qualification'], 34000, 'beach'],
  poolOnly: [['Πτυχίο Πισίνας', 'Pool qualification'], 36000, 'pool'],
  greek: [['Πρώτες Βοήθειες · ΕΝΑΚ', 'First Aid · ENAK'], 8000, 'aid'],
  efr: [['Πρώτες Βοήθειες · Διεθνές EFR', 'First Aid · International EFR'], 14000, 'aid'],
  double: [['Ελληνικό + EFR', 'Greek + EFR'], 14000, 'aid'],
  children: ['EFR Care for Children', 14000, 'aid'],
  full: [['Ακτή + Πισίνα + Α΄ Βοήθειες', 'Beach + Pool + First Aid'], 78000, 'beach', 'pool', 'aid'],
  poolAid: [['Πισίνα + Α΄ Βοήθειες', 'Pool + First Aid'], 44000, 'pool', 'aid'],
  boatOnly: [['Ταχύπλοο', 'Powerboat'], 38000, 'boat'],
  coastBoat: [['Ακτή + Ταχύπλοο', 'Beach + Powerboat'], 72000, 'beach', 'boat'],
  start: [['Κολύμβηση · Αρχάριοι', 'Swimming · Beginners'], 3500, 'swim'],
  tech: [['Κολύμβηση · Τεχνική & αντοχή', 'Swimming · Technique & stamina'], 3500, 'swim'],
  prep: [['Κολύμβηση · Προετοιμασία εξετάσεων', 'Swimming · Exam preparation'], 3500, 'swim'],
};
const people = [
  ['Νίκος Γιοβανίδης', 'Nikos Giovanidis', 'Διευθυντής', 'Director'],
  ['Τζένη Κατσαρού', 'Jenny Katsarou', 'Δημόσιες σχέσεις', 'Public relations'],
  ['Βάσω Χαΐτα', 'Vaso Chaita', 'Σύμβουλος εκπαίδευσης', 'Education advisor'],
  [
    'Στάθης Χατζηστεφάνου',
    'Stathis Chatzistefanou',
    'Εκπαιδευτής · Ακτή & πισίνα',
    'Instructor · Beach & pool',
  ],
  ['Μαρία Δελατόλα', 'Maria Delatola', 'Εκπαιδεύτρια · Πρώτες βοήθειες', 'Instructor · First aid'],
  ['Αντώνης Λεμονής', 'Antonis Lemonis', 'Ιατρός εκπαιδευτής', 'Medical instructor'],
  ['Μαρία Ανδρικάκη', 'Maria Andrikaki', 'Βοηθός εκπαιδευτή', 'Assistant instructor'],
  ['Δημήτρης Βεντούρης', 'Dimitris Ventouris', 'Εκπαιδευτής · Πρώτες βοήθειες', 'Instructor · First aid'],
  [
    'Κωνσταντίνος Γιοβανίδης',
    'Konstantinos Giovanidis',
    'Εκπαιδευτής · Ταχύπλοο & Jet Ski',
    'Instructor · Powerboat & Jet Ski',
  ],
  ['Γιώργος Τσουκαλάς', 'Giorgos Tsoukalas', 'Εκπαιδευτής · Αγγλικά', 'Instructor · English'],
  ['Εφραίμ Χαλκιάς', 'Efraim Chalkias', 'Εκπαιδευτής · Ακτή & πισίνα', 'Instructor · Beach & pool'],
  ['Μαρία Μήτσου', 'Maria Mitsou', 'Εκπαιδεύτρια pt · Ακτή & πισίνα', 'Instructor PT · Beach & pool'],
];
const books = [
  ['lg01', 'Πριν συμβεί το περιστατικό', 'Before the Incident', 790, 1027],
  ['pb01', 'Πριν λύσεις τους κάβους', 'Before Casting Off', 790, 1027],
  ['fs01', 'Οικογένεια και νερό', 'Families and Water', 690, 897],
  ['lg02', '24 επιχειρησιακά σενάρια ναυαγοσωστικής', '24 Lifeguard Scenarios', 1290, 1677],
  ['fa01', 'Πρώτες βοήθειες · Τα πρώτα λεπτά', 'First Aid · The First Minutes', 0],
  ['set01', 'Συλλογή ασφάλειας · Οι τρεις πρώτοι οδηγοί', 'Safety collection · First three guides', 1690],
];
const albums = [
  ['Ακτή', 'Beach'],
  ['Πισίνα', 'Pool'],
  ['Πρώτες Βοήθειες', 'First aid'],
  ['Ταχύπλοα', 'Powerboats'],
  ['Κάλυψη', 'Patrols'],
  'Rescue Team',
  ['Διεθνείς δράσεις', 'Events'],
  ['Αρχείο', 'Archive'],
];
const albumIds = [
  [40, 48, 58],
  [41, 59, 67],
  [42, 68, 77],
  [43, 78, 88],
  [44, 89, 99],
  [45, 100, 108],
  [46, 109, 116],
  [47, 117, 123],
].map(([a, b, c]) => [a, ...Array.from({ length: c - b + 1 }, (_, i) => b + i)]);
const filmGroups = [
  ['Εκπαίδευση', 'Education'],
  ['Τεχνικές', 'Techniques'],
  ['Επιχειρήσεις', 'Operations'],
  ['Προγράμματα', 'Courses'],
  'Rescue Team',
  ['Αρχείο', 'Archive'],
  ['Μικρά μαθήματα', 'Micro-lessons'],
];
const filmNames = `Ο Βασίλης Καλλίδης σε ρόλο ναυαγοσώστη|A day on duty with Vasilis Kallidis
Παιδιά και πρόληψη πνιγμών|Children and drowning prevention
Ασφάλεια στην παραλία|Beach safety
Κολύμβηση σε μεγαλύτερη ηλικία|Swimming later in life
Παιδεία των λουομένων|Water awareness
Η εκπαίδευση του ναυαγοσώστη|Training a lifeguard
Ατυχήματα στην παραλία|Beach incidents
Πρώτες βοήθειες στον πνιγμό|First aid and drowning
Διάσωση με Jet Ski|Jet Ski rescue
Τεχνική διάσωσης στη θάλασσα|Sea rescue techniques
Αντιμετώπιση πνιγμού|Responding to drowning
Στιγμές σε υπηρεσία|On patrol
Η ομάδα στο σκάφος|The boat crew
Διάσωση με R-15|R-15 rescue
Μηχανοκίνητος εξοπλισμός|Motorised equipment
Κάλυψη στη Σαντορίνη|Patrolling Santorini
Οργάνωση της ακτής|Beach operations
ENAK Rescue Services
Art of Rescue
Εκπαίδευση και επάγγελμα|A career in lifesaving
Ο ρόλος μας στην παραλία|Our role on the beach
Ναυαγοσωστική στην Ελλάδα|Lifesaving in Greece
Ocean Heroes
Lifeguard Stories · Κατερίνα|Lifeguard Stories · Katerina
Σε επιφυλακή στην ακτή|On alert
Η ομάδα ENAK Lifeguards|Meet ENAK Lifeguards
Η ομάδα σε δράση|Rescuers in action
Ημέρα πρόληψης θαλάσσιων ατυχημάτων|Maritime accident prevention day
Η ανάγκη για ναυαγοσώστες|Why lifeguards matter
Στοιχεία για τους πνιγμούς|Drowning statistics
Επιτήρηση στις ελληνικές ακτές|Patrolling Greek beaches
Δημόσια συζήτηση για την πρόληψη|A conversation on prevention
One Morning · ΕΝΑΚ|One Morning · ENAK
Επετειακή συνεργασία|Anniversary collaboration
Η ΕΝΑΚ στις ειδήσεις|ENAK in the news
Το αφιέρωμα του Νέου Καναλιού|New Channel feature
Πνιγμοί στις ελληνικές θάλασσες|Drowning in Greek waters
Συζήτηση για την κάλυψη|Discussing beach patrols
ΚΑΡΠΑ από ναυαγοσώστη|CPR demonstration
Υποβρύχια προσέγγιση|Underwater approach
Επιχείρηση με σκάφος R-15|R-15 operation`
  .split('\n')
  .map((s) => (s.includes('|') ? s.split('|') : s));
const filmGroup = (i) => [6, 11, 17, 22, 27, 38, 41].findIndex((x) => i < x);
