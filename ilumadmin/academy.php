<?php
declare(strict_types=1);

// Editors can change text and prices, never markup, links, archived originals or exam keys.
const GUIDE_NAMES=[
    'copyHome'=>'Αρχική · ΕΝΑΚ 2027','copyQuiz'=>'Κουίζ επιλογής','copyBeach'=>'Εκπαίδευση Ακτής',
    'copyPool'=>'Εκπαίδευση Πισίνας','copyAid'=>'Σχολή Πρώτων Βοηθειών','copyRegistration'=>'Εγγραφή μαθητή',
    'copyCoverage'=>'Κάλυψη για επιχειρήσεις','copyRenew'=>'Ανανέωση · οδηγίες','copyCareer'=>'Κέντρο Καριέρας',
    'world'=>'Διεθνείς οργανισμοί','abroad'=>'Εργασία στο εξωτερικό','evaluation'=>'Κριτήρια αξιολόγησης',
    'edla'=>'Οδηγός e-ΔΛΑ','shoreDocs'=>'Φάκελος Ακτής','poolDocs'=>'Φάκελος Πισίνας',
    'home'=>'Αρχική','calendar'=>'Τιμές, ενάρξεις και αξιολογήσεις','reviews'=>'Κριτικές αποφοίτων',
    'pathway'=>'Πώς γίνεσαι ναυαγοσώστης','beach'=>'Σχολή Ακτής','pool'=>'Σχολή Πισίνας',
    'boat'=>'Ταχύπλοο','swim'=>'Κολύμβηση','aid'=>'Πρώτες βοήθειες',
    'documents'=>'Δικαιολογητικά','renew'=>'Ανανεώσεις','interest'=>'Ενδιαφέρον για σχολές',
    'academy'=>'Ακαδημία','history'=>'Ιστορία','facilities'=>'Εγκαταστάσεις','rescue'=>'Rescue Team',
    'teach'=>'Εκπαιδευτές','jobsBeach'=>'Εργασία στην ακτή','jobsPool'=>'Εργασία στην πισίνα',
    'career'=>'Καριέρα','hiring'=>'Πρόσληψη','projects'=>'Έργα','coverage'=>'Κάλυψη',
    'hotels'=>'Ξενοδοχεία','hotelStaff'=>'Στελέχωση ξενοδοχείων','municipal'=>'Δήμοι',
    'eventCover'=>'Εκδηλώσεις','raceCover'=>'Αγώνες','business'=>'Εταιρική εκπαίδευση',
    'books'=>'Βιβλία','bookOrders'=>'Παραγγελίες βιβλίων','shop-payment'=>'Κατάστημα · Πληρωμές',
    'shop-delivery'=>'Κατάστημα · Παραλαβή','shop-returns'=>'Κατάστημα · Επιστροφές',
    'shop-terms'=>'Κατάστημα · Όροι','training-terms'=>'Όροι εκπαίδευσης'
];
function guideDefaults(string $key,string $lang): array {
    static $data;
    $data??=json_decode(file_get_contents(__DIR__.'/academy.json'),true,128,JSON_THROW_ON_ERROR);
    if (!isset(GUIDE_NAMES[$key],$data[$key][$lang])) throw new Denied();
    return $data[$key][$lang];
}
function guideDate(string $s): bool {
    return preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D',$s,$m) && checkdate((int)$m[2],(int)$m[3],(int)$m[1]);
}
function guideCalendar(array $rows): void {
    $v=array_column($rows,1);
    foreach (array_slice($v,0,8) as $amount)
        if (!preg_match('/^\d{1,5}(\.\d{1,2})?$/D',$amount) || $amount<=0)
            throw new InvalidInput('Χρησιμοποίησε θετικούς αριθμούς με έως δύο δεκαδικά ψηφία.');
    if ($v[1]>$v[0] || $v[5]>=100 || $v[6]>$v[7]) throw new InvalidInput('Έλεγξε την προσφορά, την έκπτωση και τις τιμές πρώτων βοηθειών.');
    foreach (array_slice($v,8,3) as $dates)
        if ($dates!=='-' && !(str_starts_with($dates,'weekly:') && guideDate(substr($dates,7)))) foreach (explode(',',$dates) as $date)
            if (!guideDate(trim($date))) throw new InvalidInput('Δώσε έγκυρες ημερομηνίες με μορφή ΕΕΕΕ-ΜΜ-ΗΗ ή παύλα.');
    if (!preg_match('/^[0-5](\.\d{1,2})?$/D',$v[11]) || $v[11]>5 || !preg_match('/^\d{1,7}$/D',$v[12]) || !guideDate($v[13]))
        throw new InvalidInput('Έλεγξε τη βαθμολογία, το πλήθος και την ημερομηνία αξιολογήσεων.');
}
function guideBody(string $key,string $lang): string {
    $calendar=$key==='calendar';
    $rows=[];
    foreach (guideDefaults($key,$lang) as $i=>[$heading]) {
        $h=($calendar||str_starts_with($key,'copy'))?$heading:field('h'.$i,200);
        $b=field('b'.$i,$calendar?512:4500);
        if (preg_match('/[<>]|\{\{media:/i',$h.$b)) throw new InvalidInput('Επιτρέπεται μόνο απλό κείμενο.');
        if ($calendar && ($i<8 || $i===11)) $b=str_replace(',','.',$b);
        $rows[]=[$h,$b];
    }
    if ($calendar) guideCalendar($rows);
    return json_encode($rows,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
}
// The staff action already runs inside a transaction. Compare both versions before saving.
function guideVersions(PDO $db,string $key,string $lang,bool $lock=false): array {
    $versions=[];
    foreach (rows($db,"SELECT id,live,revision,body FROM enak_cms_entries
        WHERE kind='guide' AND target=? AND lang=? ORDER BY id".($lock?' FOR UPDATE':''),[$key,$lang]) as $d) {
        $slot=(int)$d['live'];
        if (isset($versions[$slot])) throw new InvalidInput('Χρειάζεται έλεγχος διπλής εγγραφής από τον διαχειριστή.');
        $versions[$slot]=$d;
    }
    return $versions;
}
function guideStamp(array $versions): string {
    $ids=[];
    foreach ([0,1] as $i) $ids[]=($versions[$i]['id']??0).'-'.($versions[$i]['revision']??0);
    return implode('/',$ids);
}
function guideSave(PDO $db): array {
    $key=choice('target',GUIDE_NAMES);
    $lang=choice('lang',['el'=>1,'en'=>1]);
    $live=(int)choice('live',[0=>true,1=>true]);
    $body=guideBody($key,$lang);
    $versions=guideVersions($db,$key,$lang,true);
    if (guideStamp($versions)!==field('version',64)) throw new InvalidInput('Η ενότητα άλλαξε. Άνοιξέ την ξανά πριν αποθηκεύσεις.');
    $id=(int)($versions[$live]['id']??0);
    if ($id) {
        changed(run($db,"UPDATE enak_cms_entries SET body=?,posted=?,revision=revision+1
            WHERE kind='guide' AND id=? AND revision=?",[$body,date('Y-m-d'),$id,$versions[$live]['revision']]));
    } else {
        run($db,"INSERT INTO enak_cms_entries(kind,target,lang,title,posted,body,excerpt,tags,seo,live)
            VALUES('guide',?,?,?,?,?,'','','',?)",[$key,$lang,GUIDE_NAMES[$key],date('Y-m-d'),$body,$live]);
        $id=(int)$db->lastInsertId();
    }
    if ($live && isset($versions[0]))
        changed(run($db,"DELETE FROM enak_cms_entries WHERE kind='guide' AND id=? AND live=0 AND revision=?",
            [$versions[0]['id'],$versions[0]['revision']]));
    return [$id,['kind'=>'guide','target'=>$key,'lang'=>$lang]];
}
function guidePanel(PDO $db,string $error): string {
    $key=$_GET['target']??'';
    $lang=$_GET['lang']??'el';
    if (!is_string($key) || !is_string($lang)) throw new Denied();
    $title=CMS_KINDS['guide'];
    if ($key==='') {
        $status=[];
        foreach (rows($db,"SELECT lang,target,live FROM enak_cms_entries WHERE kind='guide'") as $d)
            $status[$d['target']][$d['lang']][]=$d['live']?'Δημόσιο':'Προσχέδιο';
        $table=[];
        foreach (GUIDE_NAMES as $id=>$name) {
            $row=[e($name)];
            foreach (['el','en'] as $code) {
                if ($id==='calendar' && $code==='en') { $row[]='Κοινές τιμές'; continue; }
                $row[]=linkTo('articles',implode(' · ',$status[$id][$code]??['Αρχικό κείμενο']),
                    ['kind'=>'guide','target'=>$id,'lang'=>$code]);
            }
            $table[]=$row;
        }
        return block($title,table(['Σελίδα','Ελληνικά','English'],$table),linkTo('articles','Άρθρα και σελίδες'));
    }
    $defaults=guideDefaults($key,$lang);
    $versions=guideVersions($db,$key,$lang);
    $current=$versions[0]??$versions[1]??null;
    $values=$current?json_decode($current['body'],true,128,JSON_THROW_ON_ERROR):$defaults;
    $calendar=$key==='calendar';
    $version=guideStamp($versions);
    if ($error && is_string($_POST['version']??null)) $version=$_POST['version'];
    $s='<p>'.(isset($versions[0])?'Επεξεργάζεσαι προσχέδιο. ':'').'Η αποθήκευση προσχεδίου διατηρεί τη δημόσια έκδοση. Η δημοσίευση ενημερώνει τον ιστότοπο.</p>';
    if (str_starts_with($key,'copy')) $s.='<p>Διατήρησε τα πεδία σε αγκύλες {…}. Ενημερώνονται από τις τιμές, ενάρξεις και αξιολογήσεις.</p>';
    if ($calendar) $s.='<p>Ισχύουν και στις δύο γλώσσες. Για εβδομαδιαία επανάληψη από συγκεκριμένη ημέρα γράψε weekly:2027-01-11. Γράψε τιμές σε ευρώ και ημερομηνίες με κόμμα μεταξύ τους, π.χ. 2027-01-11, 2027-01-18. Η παύλα σημαίνει κατόπιν συνεννόησης. Οι παλιές ημερομηνίες κρύβονται αυτόματα.</p>';
    $s.=form('cmsEntry',['kind'=>'guide','target'=>$key,'lang'=>$lang,'version'=>$version],'cms-form');
    foreach ($defaults as $i=>[$heading,$body]) {
        [$h,$b]=$values[$i]??[$heading,$body];
        if ($error && is_string($_POST['h'.$i]??null)) $h=$_POST['h'.$i];
        if ($error && is_string($_POST['b'.$i]??null)) $b=$_POST['b'.$i];
        if ($calendar) $s.=input('b'.$i,$heading,$i===13?'date':'text',$b,'required maxlength="512"');
        elseif (str_starts_with($key,'copy')) $s.='<label>'.e($heading).'<textarea name="b'.$i.'" required rows="3" maxlength="4500">'.e($b).'</textarea></label>';
        else $s.=input('h'.$i,'Τίτλος '.($i+1),'text',$h,'required maxlength="200"').
            '<label>Κείμενο<textarea name="b'.$i.'" required rows="5" maxlength="4500">'.e($b).'</textarea></label>';
    }
    $s.=selectField('live','Ενέργεια',[0=>'Αποθήκευση προσχεδίου',1=>'Δημοσίευση'],0).submit('Αποθήκευση');
    $page=['copyHome'=>'','copyQuiz'=>'','copyBeach'=>'beach','copyPool'=>'pool','copyAid'=>'aid',
        'copyCoverage'=>'coverage','copyRegistration'=>'registration','copyRenew'=>'renew','copyCareer'=>'career','edla'=>'renew','abroad'=>'world','calendar'=>'classes','bookOrders'=>'books','home'=>''][$key]??$key;
    $s.='<a class="link" target="_blank" rel="noopener" href="/#/'.($lang==='en'?'en/':'').e($page).'">Προβολή δημόσιας έκδοσης</a>';
    return block(GUIDE_NAMES[$key].' · '.($calendar?'EL + EN':strtoupper($lang)),$s,linkTo('articles',$title,['kind'=>'guide']));
}
