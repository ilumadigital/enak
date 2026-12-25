<?php
function h(mixed $s):string{return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function t($el,$en){global $lang;return $lang==='el'?$el:$en;}
function url($slug=''){return t('/','/en/').($slug?$slug.'/':'');}
function money($v){return number_format($v/100,($v%100?2:0),t(',','.'),'').' €';}
function when($s){return date('d.m.Y · H:i',strtotime($s));}
function linkTo($slug,$title,$class=''){return '<a class="'.h($class).'" href="'.h(url($slug)).'">'.h($title).'</a>';}
function media(string $name):string{
    // Only the academy's original public images are referenced in this preview.
    if(isIluma() && (isCatalogueOnly() || !is_file(STORE.'/media/'.$name))){
        if(!empty($GLOBALS['admin']))return '/rescue.svg';
        static $urls=null;
        if($urls===null){
            $urls=[];
            $fp=fopen(ROOT.'/docs/media.csv','r');
            while($line=fgetcsv($fp,0,',','"','')){
                if(str_starts_with($line[1]??'','https://enak.gr/wp-content/uploads/'))$urls[$line[0]]=$line[1];
            }
            fclose($fp);
        }
        return $urls[$name]??'/rescue.svg';
    }
    return '/media/'.rawurlencode($name);
}
function pageData($slug,$lang,$rev=null):array{
    if(isCatalogueOnly())return [];
    $item=$rev?row('SELECT body FROM versions WHERE slug=? AND locale=? AND revision=?',[$slug,$lang,$rev]):
        row('SELECT body FROM pages p JOIN versions v ON p.slug=v.slug AND p.locale=v.locale AND p.published=v.revision WHERE p.slug=? AND p.locale=?',[$slug,$lang]);
    return $item?json_decode($item['body'],true):[];
}
function field($name,$label,$value='',$type='text',$required=true){
    echo '<label>'.h($label).'<input name="'.h($name).'" type="'.h($type).'" value="'.h($value).'" '.($required?'required':'').'></label>';
}
function hidden($name,$value){echo '<input type="hidden" name="'.h($name).'" value="'.h($value).'">';}
function form($action){echo '<form method="post" enctype="multipart/form-data">';hidden('csrf',$_SESSION['csrf']);hidden('action',$action);}
function submit($label){echo '<button class="btn">'.h($label).'</button></form>';}
function getText($name,$limit=180,$required=true):string{
    $s=$_POST[$name]??'';
    check(is_string($s) && strlen($s)<=$limit && (!$required||trim($s)!==''));
    return trim($s);
}
function jump($path){header('Location: '.$path,true,303);exit;}
function allowed($permission):bool{
    $role=$_SESSION['role']??'';
    return $role==='owner'||in_array($permission,[
        'office'=>['students','requests','schedule','orders'],'finance'=>['orders'],'editor'=>['content'],'teacher'=>['schedule-read']
    ][$role]??[],true);
}
function need($permission){check(allowed($permission),'denied');}
function localEmail():string{
    $email=getText('email',254);
    check(filter_var($email,FILTER_VALIDATE_EMAIL)!==false && str_ends_with($email,'.test'),'email');
    return $email;
}
function bookPrice(string $sku,bool $lock=false):array{
    $b=row('SELECT * FROM books WHERE sku=? AND active=1'.($lock?' FOR UPDATE':''),[$sku]);
    check($b && is_file(STORE.'/books/'.$b['asset']),'missing');
    return ['lines'=>[],'file'=>$b['asset'],'book'=>$sku,'total'=>$b['cents']];
}
$programs=[
    'beach'=>[t('Ακτή','Beach'),t('3 εβδομάδες','3 weeks'),'a-89.jpg','beach-lifeguard',
        t('Για όσους θέλουν να εργαστούν σε οργανωμένη παραλία. Προετοιμάσου για τις εξετάσεις της Λιμενικής Αρχής με θεωρία και πρακτική διάσωσης στη θάλασσα.','For people planning to work on supervised beaches. Prepare for the Port Authority exams through theory and practical rescue training in open water.'),
        t('Η φοίτηση δεν απονέμει άδεια. Ακολουθούν θεωρητική εξέταση, πρακτική και αθλητικές δοκιμασίες. Τα κρατικά τέλη καταβάλλονται χωριστά.','The course prepares you for licensing. Written, practical and fitness tests follow. Government fees are paid separately.'),
        t('Θα χρειαστείς άδεια ταχυπλόου. Αν δεν την έχεις, μπορείς να εκπαιδευτείς παράλληλα. Τα 380 € καταβάλλονται χωριστά στη γραμματεία.','You will need a speedboat licence. If needed, train in parallel and pay €380 separately at the academy office.')],
    'pool'=>[t('Πισίνα','Pool'),t('4 ημέρες','4 days'),'pool.jpg','pool-lifeguard',
        t('Για εργασία σε πισίνα. Συνδύασε θεωρία με πρακτική στο νερό και προετοιμασία για την πιστοποίηση ναυαγοσώστη πισίνας.','Train for work at a swimming pool with theory, pool practice and preparation for certification.'),
        t('Το κόστος περιλαμβάνει την εξέταση. Η έκπτωση αφορά μόνο τα δίδακτρα.','The exam is included in the price. Discounts apply only to tuition.'),
        t('Για την ειδική τιμή χρειάζεται έλεγχος δικαιολογητικού από τη γραμματεία.','The office must verify eligibility before you can use the reduced rate.')],
    'aid'=>[t('Πρώτες Βοήθειες','First Aid'),t('1 ημέρα · 7 ώρες','1 day · 7 hours'),'a-63.jpg','first-aid',
        t('Για ιδιώτες και ομάδες που χρειάζονται εκπαίδευση πρώτων βοηθειών. Επίλεξε ελληνική πιστοποίηση, διεθνές EFR ή και τα δύο.','For individuals and teams. Choose Greek certification, international EFR or both.'),
        t('Η εκπαίδευση περιλαμβάνει πρακτική στην ΚΑΡΠΑ. Για το EFR καλύπτεται και η χρήση AED.','Training includes hands-on CPR practice. EFR also covers AED use.'),
        t('Για Care for Children ή εταιρική εκπαίδευση ζήτησε πρόγραμμα από την ομάδα μας.','For Care for Children or workplace training, ask the team for a programme.')],
];
$pages=[
    ''=>t('Ελληνική Ναυαγοσωστική Ακαδημία','Hellenic Lifeguard Academy'),
    'courses'=>t('Σχολές','Courses'),'schedule'=>t('Τμήματα','Dates'),
    'team'=>t('Η ομάδα','Our team'),'rescue'=>t('Η ΕΝΑΚ σε δράση','ENAK in action'),
    'business'=>t('Κάλυψη για επιχειρήσεις','Business services'),'career'=>t('Καριέρα','Careers'),
    'gallery'=>t('Ταινίες','Films'),'stories'=>t('Ιστορίες','Stories'),
    'e-class'=>'eClass','enak-books'=>'ENAK Books','contact'=>t('Επικοινωνία','Contact'),
    'feedback'=>t('Αξιολόγηση σχολής','Course feedback'),'search'=>t('Αναζήτηση','Search')
];
foreach($programs as $key=>$v)$pages[$v[3]]=$key==='aid'?$v[0]:t('Ναυαγοσώστης '.($key==='beach'?'Ακτής':'Πισίνας'),$v[0].' Lifeguard');
$people=[
    ['Νίκος Γιοβανίδης','Nikos Giovanidis','Διευθυντής','Director','director.jpg'],
    ['Τζένη Κατσαρού','Jenny Katsarou','Δημόσιες σχέσεις','Public relations','office.jpg'],
    ['Στάθης Χατζηστεφάνου','Stathis Chatzistefanou','Εκπαιδευτής','Instructor','trainer.jpg'],
    ['Βάσω Χαΐτα','Vaso Chaita','Σύμβουλος εκπαίδευσης','Training advisor','assistant.jpg'],
    ['Μαρία Δελατόλα','Maria Delatola','Εκπαιδεύτρια','Instructor',''],
    ['Αντώνης Λεμονής','Antonis Lemonis','Ιατρός εκπαιδευτής','Physician and instructor','']
];
require __DIR__.'/directory.php';
