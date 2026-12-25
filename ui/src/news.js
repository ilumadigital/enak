// Editorial index. Each entry leads to its original Greek article.
const newsCategories=['events','training','features','tips'];
const stories=`0|90|Ποιες παραλίες θα έχουν κάλυψη το 2027;|Beach patrols in 2027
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
0|118|Ο απόπλους του Αχαιού στην κακοκαιρία|The Achaίos in rough weather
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
0|59|Το πλαίσιο για τις πισίνες το 2022|Pool regulations in 2022`.split('\n').map((line,i)=>{const [cat,pic,el,eng]=line.split('|');return {cat:newsCategories[cat],pic:+pic,name:[el,eng],date:archive[i][0],url:'https://enak.gr/'+archive[i][1]}});
function newsGrid(ids){
 return '<div class="cards">'+join(ids,i=>{const s=stories[i];return link('post/'+i,img(s.pic)+`<small>${L(s.cat)}　 /　${s.date}</small><h3>${tr(s.name)}</h3>`,'story')})+'</div>'
}
function postPage(i){
 const s=stories[i];
 if(!s)return missing();
 const leads=[
 ['Πριν από κάθε θερινή περίοδο, οι τοπικές αποφάσεις για τις πολυσύχναστες ακτές επηρεάζουν την οργάνωση της επιτήρησης. Για τον δήμο, ο σχεδιασμός ξεκινά από τα σημεία κάλυψης, τις βάρδιες και τον εξοπλισμό κάθε πόστου.','Local beach classifications shape summer patrols. For municipalities, planning begins with stations, shifts and equipment.'],
 ['Ζήτησε να δεις πού θα κάνεις πρακτική, ποιος θα σε εκπαιδεύσει και τι περιλαμβάνουν τα δίδακτρα. Έλεγξε χωριστά ποιον τίτλο αποκτάς και ποιες εξετάσεις ακολουθούν.','Ask where you will practise, who will teach you and which fees are included. Check the qualification and exam process separately.'],
 ['Η ομάδα ενός ξενοδοχείου χρειάζεται κοινή εικόνα για το πόστο, τον εξοπλισμό και το πρόγραμμα επιτήρησης. Ο οδηγός της Ακαδημίας συγκεντρώνει τα σημεία ελέγχου πριν υποδεχτεί η πισίνα τους πρώτους επισκέπτες.','A hotel team needs a shared plan for the station, equipment and patrol schedule. The academy guide covers pre-opening checks.'],
 ['Με σημείο εκκίνησης τη λήξη της άδειας, οργάνωσε την επικοινωνία με τη γραμματεία και δες ποια δικαιολογητικά αφορούν τη δική σου διαδρομή.','Start with your expiry date, check the relevant documents and allow time to speak with student services.']
 ];
 const related=['announcements','schools','world','lessons'][newsCategories.indexOf(s.cat)];
 return cover(L(s.cat),tr(s.name),s.pic,s.date)+`<article class="wrap reading pad"><div><p class="lead">${leads[i]?tr(leads[i]):t('Από το αρχείο της ΕΝΑΚ, στην ενότητα «'+L(s.cat)+'». Η καταχώριση δημοσιεύτηκε στις '+s.date+'.','From the academy’s '+L(s.cat)+' archive, published on '+s.date+'.')}</p>
 ${ext(s.url,t('Ολόκληρο το άρθρο στην ΕΝΑΚ','Read the original in Greek'),'btn')}</div>${rowLinks([s.cat,related,'news'])}</article><section class="wrap pad">${head(mark(),t('Διάβασε επίσης','More stories'))}${newsGrid([1,2,3].map(n=>(i+n)%stories.length))}</section>`
}
function teamGrid(ids){
 return '<div class="people">'+join(ids,i=>{let p=people[i];return btn('person:'+i,img(uploads+portraits[i],p[+en])+'<strong>'+p[+en]+'</strong><small>'+p[2+Number(en)]+'</small>','person')})+'</div>'
}
function person(i){
 const p=people[i];const related=({0:['history'],1:['contact'],2:['schools'],3:['beach','pool'],4:['aid'],5:['aid'],6:['schools'],7:['aid'],8:['boat'],9:['schools'],10:['beach','pool'],11:['beach','pool']})[i];
 show(bar(L('team'))+`<div class="sheetbody profile">${img(uploads+portraits[i],p[+en])}<h2>${p[+en]}</h2><p>${p[2+Number(en)]}</p>${rowLinks(related)}</div>`)
}
function teamPage(){
 return pageTitle(L('team'),mark())+`<div class="wrap pad">${join([[[0],t('Διοίκηση','Management')],[[1,2],t('Διοικητική υποστήριξη','Office')],[[3,4,5,6,7,8,9,10,11],t('Εκπαιδευτές','Instructors')]],([ids,heading])=>'<section class="staff"><h3>'+heading+'</h3>'+teamGrid(ids)+'</section>')}${more('teach')}</div>`
}
let lightIds=[];
function galleryGrid(){
 lightIds=albumIds.flatMap((ids,i)=>filter==='all'||+filter===i?ids:[]);
 return '<div class="photos">'+join(lightIds,(n,i)=>btn('photo:'+i,img(n,tr(albums[albumIds.findIndex(a=>a.includes(n))])+' · '+(i+1))))+'</div>'
}
function photoView(i){
 const n=lightIds[i],l=lightIds.length;
 show(bar(tr(albums[albumIds.findIndex(a=>a.includes(n))])+'　'+(i+1)+' / '+l)+`<div class="light">${btn('photo:'+((i+l-1)%l),icon('prev'),'round','aria-label="'+t('Προηγούμενη','Previous')+'"')}${img(n,L('gallery'),'',true)}${btn('photo:'+((i+1)%l),icon('next'),'round','aria-label="'+t('Επόμενη','Next')+'"')}</div>`,'cinema');
 panel.dataset.photo=i
}
function filmView(i,load=false){
 const id=filmIds[i];const url='https://www.youtube.com/watch?v='+id;
 show(bar(tr(filmNames[i]))+`<div class="screen">${load?`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&cc_load_policy=1" title="${esc(tr(filmNames[i]))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`:
 img([49,42,43,44,45,116,76][filmGroup(i)],'','background',true)+'<div>'+btn('stream:'+i,'<i class="play"></i>'+t('Αναπαραγωγή','Play'),'film')+'<p>'+t('Με την επιλογή σου φορτώνεται ο εξωτερικός player του YouTube.','Play to load the external YouTube player.')+'</p></div>'}</div>${ext(url,t('Άνοιγμα στο YouTube','Open in YouTube'))}`,'cinema');
 delete panel.dataset.photo;
}
const matches=s=>norm(s).includes(norm(searchTerm));
function mediaGrid(){
 if(page==='gallery')return galleryGrid();
 if(['videos','lessons'].includes(page)){
 const entries=filmNames.map((x,i)=>i).filter(i=>(filter==='all'||+filter===filmGroup(i))&&matches(tr(filmNames[i])));
 return entries.length?'<div class="cards">'+join(entries,i=>btn('film:'+i,'<div class="clip">'+img([49,42,43,44,45,116,76][filmGroup(i)]).replace('src="','style="object-position:'+((i%5)*20+10)+'% center" src="')+'<i class="play"></i></div><small>'+tr(filmGroups[filmGroup(i)])+'</small><h3>'+tr(filmNames[i])+'</h3>','story'))+'</div>':noResult()
 }
 const ids=stories.map((_,i)=>i).filter(i=>(filter==='all'||filter===stories[i].cat)&&matches(tr(stories[i].name)));
 return ids.length?newsGrid(ids):noResult()
}
function noResult(){return '<p>'+t('Δεν βρέθηκε αποτέλεσμα. Δοκίμασε άλλη λέξη.','No results. Try another word.')+'</p>'}
function searchBox(){return `<label class="searchbox">${icon('search')}<input type="search" aria-label="${L('search')}" placeholder="${L('search')}" id="query" value="${esc(searchTerm)}"></label>`}
function mediaPage(){
 let list=page==='gallery'?albums:['videos','lessons'].includes(page)?filmGroups:null;
 if(page==='lessons')filter='6';if(newsCategories.includes(page))filter=page;
 return pageTitle(L(page),mark())+`<section class="wrap pad">${page==='gallery'?'':searchBox()}${list?chips(['all',...list.keys()],i=>tr(list[i])):chips(['all',...newsCategories])}<div id="filtered">${mediaGrid()}</div></section>`
}
