<?php
declare(strict_types=1);
// No configuration, stack traces or credentials in browser output.
ini_set('display_errors','0');
ini_set('log_errors','0');
ini_set('zend.exception_ignore_args','1');
ob_start();
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store, private, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src data:; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
set_error_handler(static function(int $severity,string $message): bool {
    if (!(error_reporting() & $severity)) return false;
    throw new ErrorException('runtime');
});

function stopAdmin(int $status): never {
    ob_clean();
    http_response_code($status);
    [$title,$info]=match ($status) {
        403=>['Η πρόσβαση δεν επιτρέπεται.','Έλεγξε τα δικαιώματά σου ή συνδέσου ξανά.'],
        404=>['Η σελίδα δεν βρέθηκε.','Επίστρεψε στην επισκόπηση.'],
        default=>['Η είσοδος είναι κλειδωμένη.','Το ILUMADMIN βρίσκεται σε ασφαλή λειτουργία. Επικοινώνησε με την ILUMA.']
    };
    echo '<!doctype html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ILUMADMIN · ΕΝΑΚ</title><link rel="stylesheet" href="/ilumadmin/app.css"><body class="gate"><main class="locked"><div class="brand">ILUM<span>ADMIN</span></div><div class="over">ΕΝΑΚ / '.$status.'</div><h1>'.$title.'</h1><p>'.$info.'</p><a class="button" href="'.($status===503?'/':'/ilumadmin/').'">'.($status===503?'Ιστότοπος ΕΝΑΚ':'Επισκόπηση').'</a></main></body></html>';
    exit;
}
function redirectAdmin(array $route=[]): never {
    header('Location: /ilumadmin/'.($route?'?'.http_build_query($route):''),true,303);
    exit;
}
try {
    if (PHP_VERSION_ID<80300 || ($_SERVER['HTTPS']??'')!=='on') stopAdmin(503);
    if (!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD','POST'],true)) stopAdmin(403);
    foreach (['mbstring','sodium','pdo_mysql'] as $extension) if (!extension_loaded($extension)) stopAdmin(503);
    if (!defined('PASSWORD_ARGON2ID')) stopAdmin(503);
    require __DIR__.'/core.php';
    $cfg=settings();
    if ($cfg['safe_mode'] || !is_file(__DIR__.'/vendor/autoload.php')) stopAdmin(503);
    require __DIR__.'/vendor/autoload.php';
    require __DIR__.'/actions.php';
    require __DIR__.'/views.php';
    $db=database($cfg);
    unset($cfg);
    ready($db);
    startSession();
    $user=currentStaff($db);
    $error='';
    if ($_SERVER['REQUEST_METHOD']==='POST') {
        if (!is_string($_POST['csrf']??null) || !hash_equals($_SESSION['csrf'],$_POST['csrf'])) throw new Denied();
        $action=$_POST['action']??null;
        if (!is_string($action)) throw new Denied();
        if ($action==='logout') {
            signOut();
            redirectAdmin();
        }
        if ($action==='login' && !$user) {
            $pw=$_POST['password']??null;
            $email=$_POST['email']??null;
            $otp=$_POST['otp']??null;
            if (is_string($pw) && is_string($email) && is_string($otp) && strlen($pw)<=512 && strlen($email)<=190
                && login($db,$email,$pw,trim($otp))) redirectAdmin();
            $error='Η είσοδος απέτυχε. Έλεγξε τα στοιχεία και τον νέο εξαψήφιο κωδικό ή δοκίμασε αργότερα.';
            http_response_code(401);
        } else {
            if (!$user) throw new Denied();
            try {
                $destination=save($db,$action);
                $_SESSION['flash']='Οι αλλαγές αποθηκεύτηκαν.';
                redirectAdmin($destination);
            } catch (InvalidInput $e) {
                $error=$e->getMessage();
                http_response_code(422);
            } catch (PDOException $e) {
                if ((string)$e->getCode()!=='23000') throw $e;
                http_response_code(409);
                $error='Υπάρχει ήδη αυτή η εγγραφή ή η επιλογή δεν είναι διαθέσιμη.';
            }
        }
    }
    if (!$user) loginScreen($error);
    else {
        $modules=modules($db);
        $nav=pages($user,$modules);
        $page=$_GET['p']??'home';
        if (!is_string($page) || !isset($nav[$page])) throw new Denied();
        renderAdmin($db,$user,$nav,$page,$modules,$error);
    }
} catch (Denied) {
    stopAdmin(403);
} catch (Throwable) {
    stopAdmin(503);
}
