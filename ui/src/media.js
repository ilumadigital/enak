// Public metadata. No third-party image or film binaries are redistributed.
const uploads='https://enak.gr/wp-content/uploads/';
const images={
  "40": "2021/12/a-34.jpg.webp",
  "41": "2026/12/enak-pool-lifeguard-practical-training.webp",
  "42": "2021/12/Rivios-Thanos-Photography-35.jpg.webp",
  "43": "2021/12/a-61.jpg.webp",
  "44": "2021/12/a-89.jpg.webp",
  "45": "2026/12/enak-rescue-team-shore-and-rescue-boat-mytilene-2015.webp",
  "46": "2026/12/enak-gallery-posidonia-cup-2025-rescue-boat.webp",
  "47": "2026/12/enak-gallery-archive-triathlon-2004-rescue-board.webp",
  "48": "2021/12/a-87.jpg.webp",
  "49": "2021/12/a-95.jpg.webp",
  "50": "2021/12/Rivios-Thanos-Photography-43.jpg.webp",
  "51": "2021/12/Rivios-Thanos-Photography-47.jpg.webp",
  "52": "2021/12/Rivios-Thanos-Photography-69.jpg.webp",
  "53": "2021/12/Rivios-Thanos-Photography-72.jpg.webp",
  "54": "2021/12/Rivios-Thanos-Photography-162.jpg.webp",
  "55": "2021/05/a-138.jpg.webp",
  "56": "2021/05/a-216.jpg.webp",
  "57": "2021/05/a-252.jpg.webp",
  "58": "2026/12/enak-beach-lifeguard-rescue-board-sea.webp",
  "59": "2021/12/Rivios-Thanos-Photography-20.jpg.webp",
  "60": "2021/12/Rivios-Thanos-Photography-24.jpg.webp",
  "61": "2026/12/enak-pool-lifeguard-instructor-and-trainees.webp",
  "62": "2026/12/enak-pool-lifeguard-rescue-technique-rescue-tube.webp",
  "63": "2026/12/enak-pool-lifeguard-rescue-board-practice.webp",
  "64": "2026/12/enak-beach-lifeguard-pool-training.webp",
  "65": "2026/12/enak-rescue-team-pool-training-group.webp",
  "66": "2026/12/texnikes-diasosis-nayagosostis-v2-pisina-1200x630-1.jpg",
  "67": "2026/12/exoplismos-nayagososti-pisinas-xenodoxeiou-1200x630-1.jpg",
  "68": "2021/12/a-37.jpg.webp",
  "69": "2021/12/Rivios-Thanos-Photography-29.jpg.webp",
  "70": "2021/12/Rivios-Thanos-Photography-38.jpg.webp",
  "71": "2021/12/Rivios-Thanos-Photography-39.jpg.webp",
  "72": "2021/12/Rivios-Thanos-Photography-53.jpg.webp",
  "73": "2021/05/a-40.jpg.webp",
  "74": "2021/05/a-42.jpg.webp",
  "75": "2021/05/a-46.jpg.webp",
  "76": "2026/12/enak-pool-lifeguard-first-aid-aed-cpr.webp",
  "77": "2026/12/enak-beach-lifeguard-first-aid-cpr-aed-beach.webp",
  "78": "2021/12/a-17.jpg.webp",
  "79": "2021/12/a-20.jpg.webp",
  "80": "2021/12/a-27.jpg.webp",
  "81": "2021/12/a-42.jpg.webp",
  "82": "2021/12/a-44.jpg.webp",
  "83": "2021/12/a-45.jpg.webp",
  "84": "2021/12/a-63.jpg.webp",
  "85": "2021/12/Rivios-Thanos-Photography-381.jpg.webp",
  "86": "2021/12/Rivios-Thanos-Photography-434.jpg.webp",
  "87": "2021/05/a-115.jpg.webp",
  "88": "2021/05/a-171.jpg.webp",
  "89": "2021/12/a-84.jpg.webp",
  "90": "2021/12/Rivios-Thanos-Photography-86.jpg.webp",
  "91": "2021/12/Rivios-Thanos-Photography-466.jpg.webp",
  "92": "2021/12/Rivios-Thanos-Photography-490.jpg.webp",
  "93": "2021/12/Rivios-Thanos-Photography-505.jpg.webp",
  "94": "2021/05/a-1.jpg.webp",
  "95": "2021/05/a-76.jpg.webp",
  "96": "2021/05/a-184.jpg.webp",
  "97": "2021/05/a-263.jpg.webp",
  "98": "2026/12/enak-lifeguard-services-rescue-equipment.webp",
  "99": "2026/12/enak-corporate-lifeguard-watching-sea-rescue-ring.webp",
  "100": "2026/12/enak-rescue-team-lifeguard-rescue-boat-lesvos.webp",
  "101": "2026/12/enak-rescue-team-rescue-boat-near-shore-lesvos.webp",
  "102": "2026/12/enak-rescue-team-shore-signals-mytilene-2015.webp",
  "103": "2026/12/enak-rescue-team-lookout-on-vehicle-lesvos-2015.webp",
  "104": "2026/12/enak-rescue-team-volunteers-with-vehicle.webp",
  "105": "2026/12/enak-rescue-team-mytilene-coordination-meeting-2015.webp",
  "106": "2026/12/enak-rescue-team-volunteer-lifeguards-pool-cpr-training.webp",
  "107": "2021/12/Rivios-Thanos-Photography-454.jpg.webp",
  "108": "2021/12/Rivios-Thanos-Photography-455.jpg.webp",
  "109": "2026/12/enak-gallery-posidonia-cup-2025-crew.webp",
  "110": "2026/12/enak-gallery-posidonia-cup-2025-regatta.webp",
  "111": "2026/12/enak-gallery-sydney-2000-delegation.webp",
  "112": "2026/12/enak-lifeguard-services-sports-events.webp",
  "113": "2026/12/enak-lifeguard-services-events-childrens-party.webp",
  "114": "2026/12/enak-rescue-team-volunteer-award-ceremony-2016.webp",
  "115": "2026/12/enak-rescue-team-kallithea-honorary-plaque-2016.webp",
  "116": "2021/05/a-298.jpg.webp",
  "117": "2026/12/enak-gallery-sydney-2000-team.webp",
  "118": "2026/12/enak-gallery-archive-rhodes-2002-boats.webp",
  "119": "2026/12/enak-gallery-archive-rhodes-2002-briefing.webp",
  "120": "2026/12/enak-gallery-archive-triathlon-2004-sea.webp",
  "121": "2026/12/enak-gallery-archive-triathlon-2004-team.webp",
  "122": "2021/12/a-31.jpg.webp",
  "123": "2021/12/a-29.jpg.webp"
};
const portraits=[
  "2026/12/enak-team-giovanidis-nikos-v1.webp",
  "2026/12/enak-team-katsarou-jenny-v1.webp",
  "2026/12/enak-team-chaita-vaso-v1.webp",
  "2026/12/enak-team-chatzistefanou-stathis-v1.webp",
  "2026/12/enak-team-delatola-maria-v1.webp",
  "2026/12/enak-team-lemonis-antonis-v1.webp",
  "2026/12/enak-team-andrikaki-maria-v1.webp",
  "2026/12/enak-team-ventouris-dimitris-v1.webp",
  "2026/12/enak-team-giovanidis-konstantinos-v1.webp",
  "2026/12/enak-team-tsoukalas-giorgos-v1.webp",
  "2026/12/enak-team-chalkias-efraim-v1.webp",
  "2026/12/enak-team-mitsou-maria-v1.webp"
];
const filmIds=["8kKDq1jr9t8","nA_uqN43vNE","U5ULBo2kJMc","e309DtGd6Ak","u-7WWIKHPaA","10TFhd8A6e0","JZ6mfYshVww","vdAwGWlG4w4","jTgjWYs0cgo","K0WAZ54cSZU","sk5Jxj9DBk0","4YoPEFWaxbY","cr2Zm6WCcpw","QufvwmqM5dM","9soAIYMYZTs","Y-nshdlqNKw","2bJDYo8ttL4","y-YX668ER-A","GXgtQBJr2hg","bZraMeDd9RY","H-MeCE0FCPA","U2k3dHU2LD0","Au4OMSgOK1o","hVqfCD4jgxM","OoCukWcYnck","d0bfuCgu6yM","go9pKKSUPpA","G-8l69cOgHI","Dyfi5rf_qfQ","1JdJdXrQa_s","--DD0zdaBw4","9wmgFEg4FPo","ulGbv6DEC9E","XWMNpkuIhRE","MhS7N6uA1sg","5I104yg1dOU","kMBQZdvso8M","Hijr8tYuYjA","LN_m-aqw-Rg","mM8MXHQTWyw","QufvwmqM5dM"];
const archive=[
 [
  "24/12/2026",
  "πολυσυχναστες-παραλιες-2027/"
 ],
 [
  "23/12/2026",
  "επιλογη-σχολης-ναυαγοσωστικης/"
 ],
 [
  "23/12/2026",
  "εξοπλισμος-ναυαγοσωστη-πισινας/"
 ],
 [
  "18/12/2026",
  "ανανεωση-αδειας-ναυαγοσωστη-2027/"
 ],
 [
  "18/12/2026",
  "δευτερογενης-πνιγμος-συμπτωματα/"
 ],
 [
  "14/12/2026",
  "τεχνικες-διασωσης-ναυαγοσωστη/"
 ],
 [
  "03/12/2026",
  "ναυαγοσωστες-σεζον-2027/"
 ],
 [
  "02/12/2026",
  "προετοιμασια-σχολη-ναυαγοσωστικης/"
 ],
 [
  "02/12/2026",
  "χειμερινη-κολυμβηση-ασφαλεια-κρυο-νε/"
 ],
 [
  "02/12/2026",
  "σημαδια-πνιγμου-πως-αναγνωριζεις-κιν/"
 ],
 [
  "27/11/2026",
  "ανανεωμενα-online-τεστ-προετοιμασιας-ναυα/"
 ],
 [
  "27/11/2026",
  "ο-ρολος-του-ναυαγοσωστη-στον-ελληνικο/"
 ],
 [
  "27/11/2026",
  "5-πρακτικες-συμβουλες-ασφαλειας-πισιν/"
 ],
 [
  "27/11/2026",
  "πως-γινεσαι-ναυαγοσωστης-πισινας-η-ακ/"
 ],
 [
  "18/01/2024",
  "sygrotimata-sto-las-vegas-strip-proslavanoun-navagosostes/"
 ],
 [
  "18/01/2024",
  "lorne-beach-koristi-10-eton-palevei-gia-ton-zoi-tis-meta-tin-diasosi-tis-se-grafiki-paralia/"
 ],
 [
  "18/01/2024",
  "to-nsri-apefthinei-ekklisi-sto-koino-min-klevete-ta-navagosostika-sosivia/"
 ],
 [
  "16/01/2024",
  "shark-ecology-and-marine-ecosystems-lessons-on-biodiversity/"
 ],
 [
  "16/01/2024",
  "oi-asteries-tou-mein-exoun-ypostei-pligma-alla-den-exoun-katarefsei/"
 ],
 [
  "09/01/2024",
  "great-barrier-reef-coral-survival-secret/"
 ],
 [
  "09/01/2024",
  "harbour-life-reflects-tide-progress/"
 ],
 [
  "09/01/2024",
  "keep-your-distance-people-urged-to-let-marine-mammals-be/"
 ],
 [
  "09/01/2024",
  "sozoun-mavrodelfino-sta-anoixta-tou-hainan/"
 ],
 [
  "09/01/2024",
  "meleti-ta-navagia-einai-oikologikoi-thisavroi/"
 ],
 [
  "09/01/2024",
  "erhetai-paratiritirio-timon-gia-ta-aktoploika-eisitiria-2024/"
 ],
 [
  "09/01/2024",
  "deltio-tipou-tou-ipourgeiou-naftilias-gia-ton-pnigmo-tis-ginaikas-kai-tin-vithisi-tou-istioforou/"
 ],
 [
  "03/01/2024",
  "giati-o-agios-nikolaos-ine-o-prostatis-ton-naftikon/"
 ],
 [
  "28/11/2023",
  "i-ellines-naftiki-den-eparkoun-gia-na-epandrosoun-ta-ellinikon-simferonton-plia/"
 ],
 [
  "28/11/2023",
  "dodekanisa-choris-aktoploiki-syndesi-dyo-nisia-ti-dilonei-dimarchos/"
 ],
 [
  "28/11/2023",
  "vithistike-fortigo-ploio-notioditika-tis-lesvou-se-exelixi-epixierisi-diaosis/"
 ],
 [
  "28/11/2023",
  "kovoun-ilektrika-yvridika-kai-asynodefta-aftokinita-apo-ta-ploia/"
 ],
 [
  "28/11/2023",
  "kainotomies-gia-tis-agones-aktoploikes-grammes/"
 ],
 [
  "23/11/2023",
  "eixe-8-9-bofor-ti-leei-i-etairia/"
 ],
 [
  "23/11/2023",
  "olga-kefalogianni-anavathmisi-touristikon-limenon/"
 ],
 [
  "21/11/2023",
  "katastrofiki-rypansi-apo-microplastika/"
 ],
 [
  "09/09/2022",
  "η-ελένη-σταματοπούλου-δίπλα-στο-έργο-τ/"
 ],
 [
  "02/09/2022",
  "γιατί-πνιγόμαστε-στην-ελλάδα-και-μάλι/"
 ],
 [
  "02/06/2022",
  "έκρηξη-σε-νέες-θέσεις-εργασίας-για-ν/"
 ],
 [
  "02/06/2022",
  "παραλίες-χωρίς-ναυαγοσώστες/"
 ],
 [
  "02/06/2022",
  "ναυαγοσώστες-πώς-θα-δίνουν-το-φιλί-τη/"
 ],
 [
  "02/06/2022",
  "οι-μισοί-δήμοι-δεν-τηρούν-τη-νομοθεσία/"
 ],
 [
  "02/06/2022",
  "ένα-πολύνεκρο-ναυάγιο-κάθε-καλοκαίρι/"
 ],
 [
  "02/06/2022",
  "τι-να-μας-πει-και-η-πάμελα-άντερσον-εμε/"
 ],
 [
  "02/06/2022",
  "h-αστυνομική-ρεπόρτερ-νάντια-αλεξίου-σ/"
 ],
 [
  "02/06/2022",
  "οι-άγγελοι-με-τα-κόκκινα/"
 ],
 [
  "05/01/2022",
  "νέος-νόμος-ναυαγοσώστη-πισίνας/"
 ]
];
const pdfs=[
 "https://enak.gr/wp-content/uploads/2022/02/ΠΔ-71-2020.pdf",
 "https://enak.gr/wp-content/uploads/2026/11/ENAK_ISO14001_2015_CertInspect.pdf",
 "https://enak.gr/wp-content/uploads/2026/11/ENAK_ISO22301_2019_AxiaCert_GR.pdf",
 "https://enak.gr/wp-content/uploads/2026/11/ENAK_ISO45001_2018_CertInspect.pdf",
 "https://enak.gr/wp-content/uploads/2026/11/ENAK_ISO9001_2015_CertInspect.pdf",
 "https://shop.enak.gr/wp-content/themes/enak-shop-iluma/assets/pdf/catalogue26.pdf"
];
