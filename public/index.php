<?php
declare(strict_types=1);
ini_set('display_errors','0');
header("Content-Security-Policy: default-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'");
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
set_exception_handler(function(Throwable $e){
    while(ob_get_level())ob_end_clean();
    http_response_code(500);
    error_log('Preview failure '.get_class($e).' '.basename($e->getFile()).' '.$e->getLine());
    echo 'ENAK · 500';
});
require_once dirname(__DIR__).'/app/iluma.php';
ilumaMode();
if(isIluma()){
    header("Content-Security-Policy: default-src 'self'; img-src 'self' https://enak.gr; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'");
}
require dirname(__DIR__).'/app/core.php';
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
if(!is_string($path)||!str_starts_with($path,'/')){http_response_code(400);exit;}
if($path==='/ilumadmin' || $path==='/en'){
    header('Location: '.$path.'/'.(empty($_SERVER['QUERY_STRING'])?'':'?'.$_SERVER['QUERY_STRING']),true,308);exit;
}
if(isIluma()){
    if(str_starts_with($path,'/payment/')){http_response_code(404);exit;}
    if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true) &&
        (isCatalogueOnly() || $path!=='/ilumadmin/' || $_SERVER['REQUEST_METHOD']!=='POST')){
        http_response_code(405);header('Allow: GET, HEAD');exit;
    }
}
if($path==='/payment/notify/'){
    require ROOT.'/app/commerce.php';
    require ROOT.'/app/notification.php';
}
if(PHP_SAPI==='cli-server' && preg_match('~^/(?:[a-z.-]+\.(?:css|js|svg)|fonts/[a-z.-]+\.woff2)$~D',$path) && is_file(__DIR__.$path))return false;
if($path==='/sample.txt'){header('Content-Type: text/plain');header('Content-Disposition: attachment; filename=sample.txt');readfile(__DIR__.'/sample.txt');exit;}
if($path==='/robots.txt'){header('Content-Type: text/plain');exit("User-agent: *\nDisallow: /\n");}
if(preg_match('~^/media/([a-z0-9_-]+\.(?:jpg|webp|png|mp4))$~iD',$path,$m)){
    if(isCatalogueOnly()){http_response_code(404);exit;}
    $file=STORE.$path;
    if(!is_file($file)){http_response_code(404);exit;}
    header('Content-Type: '.(new finfo(FILEINFO_MIME_TYPE))->file($file));
    readfile($file);exit;
}
if(!isCatalogueOnly()){
    session_save_path(STORE);
    session_name('ENAK_'.strtoupper(enakSetting('ENAK_ENV')));
    ini_set('session.use_strict_mode','1');
    session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax','secure'=>isset($_SERVER['HTTPS'])]);
    session_start();
    if(($_SESSION['last']??0)<time()-1800)$_SESSION=[];
    $_SESSION['last']=time();
    $_SESSION['csrf']??=token();
}else $_SESSION=[];
$lang=str_starts_with($path,'/en/')?'en':'el';
$slug=trim(substr($path,$lang==='en'?4:1),'/');
require ROOT.'/app/content.php';
require ROOT.'/app/commerce.php';
require ROOT.'/app/actions.php';
require ROOT.'/app/documents.php';
require ROOT.'/app/entitlements.php';
require ROOT.'/app/archive.php';
$admin=$slug==='ilumadmin';
if($admin)require ROOT.'/app/editor.php';
if($admin && $lang==='en'){header('Location: /ilumadmin/',true,308);exit;}
if(isIluma() && in_array($slug,['checkout','order','review','offer'],true))jump(url('schedule'));
$archive=($slug==='stories' || $slug==='search' || str_starts_with($slug,'stories/'))?archivePages($lang):[];
$pages+=$archive;
if($admin && allowed('content')){
    $pages+=archivePages(($_GET['locale']??'el')==='en'?'en':'el',true);
}
if(isset($_GET['preview']) && allowed('content') && str_starts_with($slug,'stories/')){
    $pages+=archivePages($lang,true);
}
if(!isCatalogueOnly() && !isset($pages[$slug]) && $_SERVER['REQUEST_METHOD']==='GET'){
    $old=archivedTarget(rawurldecode($path),($_GET['lang']??'')==='en'?'en':$lang);
    if($old && $old!==$path){header('Location: '.$old,true,301);exit;}
}
if(in_array($path,['/payment/return/','/payment/cancel/'],true)){
    $last=$_SESSION['hpp']??null;
    if(!$last || !isset($_SESSION['owned'][$last])){http_response_code(403);exit('ENAK · 403');}
    $back=$_SESSION['hpp_lang']==='en'?'/en':'';
    jump($back.'/order/?ref='.$last);
}
if($path==='/sitemap.xml'){
    header('Content-Type: application/xml');
    echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    $fixed=array_diff_key($pages,$archive);
    foreach(['el','en'] as $lang)foreach(array_keys($fixed+archivePages($lang)) as $s)
        echo '<url><loc>https://enak.gr'.url($s).'</loc></url>';
    exit('</urlset>');
}
if($_GET['lang']??false){
    $redirect=['become-an-enak-instructor'=>'instructors','job-application-beach-lifeguard'=>'career',
        'required-documents-for-coast-lifeguard-training'=>'beach-documents','how-to-become-a-lifeguard-in-greece'=>'beach-lifeguard',
        'privacy-policy'=>'policies','product-delivery-policy'=>'policies','coast-lifeguard'=>'beach-lifeguard','contact-us'=>'contact','enak-rescue-team'=>'rescue','e-class-en'=>'e-class','student-registration'=>'schedule','i-omada-mas'=>'team','video-gallery'=>'gallery'];
    if($_GET['lang']==='en'&&isset($pages[$redirect[$slug]??$slug])){header('Location: /en/'.($slug?($redirect[$slug]??$slug).'/':''),true,301);exit;}
}
$legacy=['registration'=>'schedule','i-omada-mas'=>'team','enak-rescue-team'=>'rescue','enak-lifeguard-services'=>'business','video-gallery'=>'gallery','hiring-application'=>'career','αίτηση-πρόσληψης'=>'career','axiologisi-sxolis'=>'feedback','ereuna-enak'=>'feedback','ευκαιρίες-καριέρας'=>'career','sxoles-navagosostikis'=>'courses','επικοινωνία'=>'contact','σχολή-ναυαγοσωστικής'=>'courses'];
$legacy+=[
    'enak'=>'academy','photo-gallery'=>'photos','swim-learning'=>'swimming','gine-ekpaideftis-enak'=>'instructors',
    'zitao-ergasia-navagosostis-aktis'=>'career','zitao-ergasia-navagosostis-pisinas'=>'career',
    'απαιτούμενα-δικαιολογητικά-ακτής-2'=>'beach-documents','απαιτούμενα-δικαιολογητικά-ακτής'=>'beach-documents',
    'απαιτούμενα-δικαιολογητικά-πισίνας'=>'pool-documents','category/enak-blog'=>'stories',
    'τεστ-ακτής'=>'exams','τεστ-πισίνας'=>'exams','τεστ-χειρισμού-ταχυπλόου-σκάφους'=>'exams',
    'lead-form'=>'contact','oroi-xrisis'=>'policies','gdpr-γκππδ'=>'policies','pliromes'=>'policies',
    'epistrofes'=>'policies','politiki-paradosis'=>'policies'
];
if(isset($legacy[rawurldecode($slug)])){header('Location: '.url($legacy[rawurldecode($slug)]),true,301);exit;}
$special=['checkout'=>t('Εγγραφή','Registration'),'review'=>t('Έλεγχος','Review'),'order'=>t('Η παραγγελία μου','My order'),'offer'=>t('Προσφορά','Quotation'),'ilumadmin'=>'ILUMADMIN'];
if(!isset($pages[$slug])&&!isset($special[$slug])){http_response_code(404);$slug='404';}
ob_start();
try{
    if($_SERVER['REQUEST_METHOD']==='POST'){
        check(hash_equals($_SESSION['csrf'],getText('csrf')),'denied');
        handle(getText('action'));
    }
    $copy=isset($pages[$slug])?pageData($slug?:'home',$lang,allowed('content')?(int)($_GET['preview']??0):null):[];
    $title=($copy['title']??'')?:($pages[$slug]??$special[$slug]??'404');
    if($admin && isCatalogueOnly())require ROOT.'/app/pending.php';
    elseif($admin)require ROOT.'/app/admin.php';
    elseif(isset($special[$slug]))require ROOT.'/app/checkout.php';
    else require ROOT.'/app/site.php';
} catch(DomainException $e){
    ob_clean();
    http_response_code($e->getMessage()==='denied'?403:422);
    $title=t('Έλεγχος στοιχείων','Check your details');
    $msg=match($e->getMessage()){
        'duplicate-class'=>t('Υπάρχει ήδη τμήμα αυτής της σχολής την ίδια ώρα. Η σειρά δεν αποθηκεύτηκε.','Duplicate class. No changes were made.'),
        'gateway-disabled'=>t('Οι πληρωμές δεν έχουν ενεργοποιηθεί στο περιβάλλον δοκιμών.','Payments are disabled on this staging site.'),
        'full'=>t('Το τμήμα έκλεισε. Επίλεξε άλλη ημερομηνία.','This class is full. Choose another date.'),
        'email'=>t('Χρησιμοποίησε δοκιμαστικό email με κατάληξη .test','Use a test email ending in .test'),
        'changed'=>t('Τα στοιχεία άλλαξαν. Έλεγξε ξανά την τιμή και την ημερομηνία.','Details changed. Check the price and date again.'),
        'denied'=>t('Δεν έχεις πρόσβαση.','Access denied.'),
        'expired'=>t('Η προσφορά δεν είναι πλέον διαθέσιμη.','This offer is no longer available.'),
        default=>t('Έλεγξε τα πεδία και δοκίμασε ξανά.','Check your entries and try again.')
    };
    echo '<section><h1>'.$title.'</h1><p>'.$msg.'</p>'.linkTo($admin?'ilumadmin':'schedule',t('Επιστροφή','Return'),'btn').'</section>';
}
$body=ob_get_clean();
require ROOT.'/app/layout.php';
