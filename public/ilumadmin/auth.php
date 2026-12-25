<?php
declare(strict_types=1);

use OTPHP\TOTP;
use PHPMailer\PHPMailer\PHPMailer;

const AREA=IA_STUDENT?'student':'staff';
const APP_ROOT=IA_STUDENT?'/myenak/':'/ilumadmin/';
const DEVICE_COOKIE=IA_STUDENT?'__Host-MyENAKDevice':'__Host-ENAKDevice';
const TRUST_SECONDS=400*86400;

function authRedirect(): never {
    header('Location: '.APP_ROOT,true,303);
    exit;
}
function clearAuth(): void {
    if (!session_regenerate_id(true)) throw new RuntimeException('session');
    $_SESSION=['area'=>AREA,'csrf'=>bin2hex(random_bytes(32))];
}
function throttle(string $group,string $identity,PDO $db,int $limit=8): bool {
    $now=time();
    return transaction($db,function() use($group,$identity,$db,$now,$limit){
        $ok=true;
        foreach (['ip:'.($_SERVER['REMOTE_ADDR']??'')=>max(35,$limit*5),'user:'.$identity=>$limit] as $source=>$max) {
            $key=hash_hmac('sha256',AREA.':'.$group.':'.$source,masterKey());
            run($db,'INSERT INTO enak_ia_limits(bucket,expires,hits) VALUES(?,?,1)
                ON DUPLICATE KEY UPDATE hits=IF(expires<=?,1,hits+1), expires=IF(expires<=?,?,expires)',
                [$key,$now+900,$now,$now,$now+900]);
            if (value($db,'SELECT hits FROM enak_ia_limits WHERE bucket=?',[$key])>$max) $ok=false;
        }
        if (random_int(1,50)===1) run($db,'DELETE FROM enak_ia_limits WHERE expires<? LIMIT 250',[$now]);
        return $ok;
    });
}
function account(PDO $db,string|int $who,bool $lock=false): ?array {
    $key=is_int($who)?'id':'email';
    $query=IA_STUDENT
        ?"SELECT s.id,s.email,s.name,p.password_hash,p.revision,'student' AS role FROM enak_ia_students s
            JOIN enak_ia_portal p ON p.id=s.id WHERE s.$key=?
            AND EXISTS (SELECT 1 FROM enak_ia_enrolments e WHERE e.student_id=s.id AND e.approved=1)"
        :"SELECT * FROM enak_ia_staff WHERE $key=? AND active=1";
    $a=one($db,$query.($lock?' FOR UPDATE':''),[$who]);
    if ($a && !IA_STUDENT && (($a['role']==='super')!==($a['email']===IA_OWNER))) return null;
    return $a;
}
function currentStudent(PDO $db,bool $lock=false): ?array {
    if (!isset($_SESSION['uid'])) return null;
    $s=account($db,$_SESSION['uid'],$lock);
    if (!$s || $s['revision']!==$_SESSION['revision'] || time()-$_SESSION['last']>1800 || time()-$_SESSION['start']>28800) {
        signOut();
        throw new Denied();
    }
    $_SESSION['last']=time();
    unset($s['password_hash']);
    return $s;
}
function sendCode(string $email,#[SensitiveParameter] string $code,bool $activate): bool {
    try {
        $cfg=settings();
        $mail=new PHPMailer(true);
        $mail->CharSet='UTF-8';
        $mail->Encoding='base64';
        $mail->Timeout=10;
        $mail->setFrom($cfg['mail_from']??'','ΕΝΑΚ',false);
        if (isset($cfg['smtp'])) {
            $s=$cfg['smtp'];
            if (!in_array($s['port'],[465,587],true) || !filter_var($s['host'],FILTER_VALIDATE_DOMAIN,FILTER_FLAG_HOSTNAME)
                || empty($s['username']) || empty($s['password'])) return false;
            $mail->isSMTP();
            $mail->Host=$s['host'];
            $mail->Port=$s['port'];
            $mail->SMTPAuth=true;
            $mail->SMTPSecure=$s['port']===465?PHPMailer::ENCRYPTION_SMTPS:PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Username=$s['username'];
            $mail->Password=$s['password'];
        }
        $mail->addAddress($email);
        $app=IA_STUDENT?'MyENAK':'ILUMADMIN';
        $purpose=$activate?'ορισμό κωδικού':'σύνδεση';
        $mail->Subject=$app.' · Επιβεβαίωση για '.$purpose;
        $mail->Body="Κωδικός για $purpose στο $app\n\n$code\n\nΙσχύει για 5 λεπτά. Μην τον κοινοποιήσεις σε κανέναν. Αν δεν ζήτησες κωδικό, ενημέρωσε τη γραμματεία.";
        return $mail->send();
    } catch (Throwable) {return false;}
}
function codeHash(#[SensitiveParameter] string $code): string {
    return hash_hmac('sha256',AREA.':'.session_id().':'.$code,masterKey());
}
function challenge(?array $account,bool $activate): bool {
    clearAuth();
    $totp=($account['role']??'')==='super';
    $code=str_pad((string)random_int(0,999999),6,'0',STR_PAD_LEFT);
    if ($account && !$totp && !sendCode($account['email'],$code,$activate)) {
        if (!$activate) return false;
        $account=null; // Never confirm that a student address is registered.
    }
    $_SESSION['pending']=['id'=>$account['id']??0,'rev'=>$account['revision']??0,'super'=>$totp,
        'activate'=>$activate,'digest'=>$totp?'':codeHash($code),'sent'=>time(),'tries'=>0];
    return true;
}
function deviceHash(): string {
    $raw=$_COOKIE[DEVICE_COOKIE]??'';
    return hash('sha256',is_string($raw)?$raw:'');
}
function deviceCookie(#[SensitiveParameter] string $token): void {
    setcookie(DEVICE_COOKIE,$token,['expires'=>$token?time()+TRUST_SECONDS:1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
}
function forgetDevice(PDO $db,array $u,int $id): void {
    $d=one($db,'SELECT token_hash FROM enak_ia_devices WHERE id=? AND area=? AND account_id=? FOR UPDATE',[$id,AREA,$u['id']]);
    if (!$d) throw new Denied();
    run($db,'DELETE FROM enak_ia_devices WHERE id=?',[$id]);
    if (hash_equals($d['token_hash'],deviceHash())) deviceCookie('');
}
function deviceList(PDO $db,array $u): array {
    return rows($db,'SELECT id,label,seen_at,token_hash FROM enak_ia_devices WHERE area=? AND account_id=? AND revision=? AND expires>? ORDER BY seen_at DESC',
        [AREA,$u['id'],$u['revision'],time()]);
}
function rememberDevice(PDO $db,array $a): string {
    $token=bin2hex(random_bytes(32));
    $agent=$_SERVER['HTTP_USER_AGENT']??'';
    $label=match(true) {
        str_contains($agent,'iPhone')=>'iPhone',str_contains($agent,'iPad')=>'iPad',
        str_contains($agent,'Android')=>'Android',str_contains($agent,'Macintosh')=>'Mac',
        str_contains($agent,'Windows')=>'Windows',default=>'Πρόγραμμα περιήγησης'
    };
    $label.=match(true) {
        str_contains($agent,'Edg/')=>' · Edge',str_contains($agent,'Firefox/')=>' · Firefox',
        str_contains($agent,'Chrome/')=>' · Chrome',str_contains($agent,'Safari/')=>' · Safari',default=>''
    };
    run($db,'DELETE FROM enak_ia_devices WHERE area=? AND account_id=? AND (expires<=? OR revision<>? OR token_hash=?)',
        [AREA,$a['id'],time(),$a['revision'],deviceHash()]);
    run($db,'INSERT INTO enak_ia_devices(area,account_id,revision,token_hash,label,expires) VALUES(?,?,?,?,?,?)',
        [AREA,$a['id'],$a['revision'],hash('sha256',$token),$label,time()+TRUST_SECONDS]);
    return $token;
}

// Lock identity and recheck revision before consuming a challenge or rotating a device token.
function completeAuth(PDO $db,int $id,int $revision,string $method,#[SensitiveParameter] string $otp='',
    bool $remember=false,?string $newHash=null): bool {
    $result=transaction($db,function() use($db,$id,$revision,$method,$otp,$remember,$newHash) {
        $a=account($db,$id,true);
        if (!$a || $a['revision']!==$revision) return null;
        if ($a['role']==='super') {
            if ($method!=='totp' || $newHash!==null) return null;
            $now=time();
            $counter=intdiv($now,30);
            if ($counter<=$a['last_otp'] || !TOTP::createFromSecret(readSeed($a['otp_seed']))->verify($otp,$now)) return null;
            run($db,'UPDATE enak_ia_staff SET last_otp=? WHERE id=?',[$counter,$id]);
        } elseif ($method==='device') {
            $valid=value($db,'SELECT id FROM enak_ia_devices WHERE area=? AND account_id=? AND revision=? AND token_hash=? AND expires>? FOR UPDATE',
                [AREA,$id,$revision,deviceHash(),time()]);
            if (!$valid) return null;
        } elseif ($method!=='email') return null;
        if ($newHash!==null) {
            if (!IA_STUDENT || $method!=='email') throw new Denied();
            run($db,'UPDATE enak_ia_portal SET password_hash=?,revision=revision+1 WHERE id=?',[$newHash,$id]);
            run($db,'DELETE FROM enak_ia_devices WHERE area=? AND account_id=?',[AREA,$id]);
            $a['revision']++;
        }
        if (!IA_STUDENT) {
            run($db,'UPDATE enak_ia_staff SET last_login=UTC_TIMESTAMP() WHERE id=?',[$id]);
            audit($db,$id,'login.'.$method);
        }
        $token=($a['role']!=='super' && ($remember || $method==='device'))?rememberDevice($db,$a):null;
        return [$a['revision'],$token];
    });
    if (!$result) return false;
    clearAuth();
    if ($result[1]) deviceCookie($result[1]);
    $_SESSION+=['uid'=>$id,'revision'=>$result[0],'start'=>time(),'last'=>time()];
    return true;
}
function authAction(PDO $db,string $action): string {
    $fail='Έλεγξε τα στοιχεία σου ή δοκίμασε αργότερα.';
    if ($action==='cancel') {clearAuth();authRedirect();}
    if ($action==='login' || (IA_STUDENT && $action==='activate')) {
        $activate=$action==='activate';
        $email=$_POST['email']??null;
        $pw=$_POST['password']??'';
        if (!is_string($email) || strlen($email)>190 || !is_string($pw) || strlen($pw)>512) return $fail;
        $email=strtolower(trim($email));
        if (!filter_var($email,FILTER_VALIDATE_EMAIL) || !throttle('login',$email,$db)) return $fail;
        $a=account($db,$email);
        if (!$activate) {
            $hash=($a['password_hash']??'')?:value($db,"SELECT password_hash FROM enak_ia_staff WHERE role='super' LIMIT 1");
            if (!password_verify($pw,$hash) || !$a || !$a['password_hash']) return $fail;
            if ($a['role']!=='super' && isset($_COOKIE[DEVICE_COOKIE]) &&
                completeAuth($db,$a['id'],$a['revision'],'device')) authRedirect();
        }
        if (($a['role']??'')!=='super' && !throttle('mail',$email,$db,5)) return $fail;
        if (!challenge($a,$activate)) return 'Δεν ήταν δυνατή η αποστολή email. Επικοινώνησε με τη γραμματεία.';
        authRedirect();
    }
    $p=$_SESSION['pending']??null;
    if (!$p || $p['sent']+300<=time() || $p['tries']>=5) {
        unset($_SESSION['pending']);
        return 'Η επιβεβαίωση έληξε. Ξεκίνησε ξανά.';
    }
    if ($action==='resend' && !$p['super']) {
        if (time()-$p['sent']<60) return 'Περίμενε ένα λεπτό πριν ζητήσεις νέο κωδικό.';
        $a=$p['id']?account($db,$p['id']):null;
        if (!$a && !$p['activate']) {clearAuth();return $fail;}
        if ($a && ($a['revision']!==$p['rev'] || $a['role']==='super' || !throttle('mail',$a['email'],$db,5))) return $fail;
        if (!challenge($a,$p['activate'])) return $fail;
        authRedirect();
    }
    if ($action!=='verify') throw new Denied();
    $otp=$_POST['otp']??null;
    $newHash=null;
    if ($p['activate']) {
        $pw=$_POST['new_password']??null;
        if (!is_string($pw) || !mb_check_encoding($pw) || mb_strlen($pw)<15 || mb_strlen($pw)>128 || $pw!==($_POST['repeat']??null))
            return 'Οι κωδικοί πρέπει να ταιριάζουν και να έχουν 15–128 χαρακτήρες.';
    }
    $_SESSION['pending']['tries']++;
    if (is_string($otp) && preg_match('/\A[0-9]{6}\z/',$otp) && $p['id'] && throttle('otp',(string)$p['id'],$db,12)
        && ($p['super'] || hash_equals($p['digest'],codeHash($otp)))) {
        if ($p['activate']) $newHash=password_hash($pw,PASSWORD_ARGON2ID);
        if (completeAuth($db,$p['id'],$p['rev'],$p['super']?'totp':'email',$otp,($_POST['remember']??'')==='yes',$newHash)) authRedirect();
    }
    if ($_SESSION['pending']['tries']>=5) {unset($_SESSION['pending']);return 'Έφτασες το όριο προσπαθειών. Ξεκίνησε ξανά.';}
    return 'Ο κωδικός δεν έγινε δεκτός. Δοκίμασε ξανά.';
}
