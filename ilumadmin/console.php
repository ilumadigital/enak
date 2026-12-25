<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') { http_response_code(404); exit; }
ini_set('display_errors','0');
ini_set('log_errors','0');
umask(0077);
require __DIR__.'/core.php';
require __DIR__.'/schema.php';

function privateWrite(string $path,#[SensitiveParameter] string $bytes): void {
    $file=fopen($path,'xb');
    if (!$file || fwrite($file,$bytes)!==strlen($bytes)) throw new RuntimeException('write');
    fclose($file);
    checkPrivate($path);
}
function ask(string $label,bool $hide=false): string {
    $tty=stream_isatty(STDIN);
    if ($tty && $hide) {
        if (!function_exists('exec')) throw new RuntimeException('echo');
        exec('stty -echo 2>/dev/null',$ignored,$status);
        if ($status!==0) throw new RuntimeException('echo');
    }
    try {
        // Only fixed prompt labels travel back to the Bash reader. Normal stdin stays unchanged.
        if ($tty) fwrite(STDERR,$label.'  ');
        elseif (getenv('ILUMADMIN_BASH')==='1') {
            fwrite(STDOUT,($hide?'@secret ':'@text ').$label."\n");
            fflush(STDOUT);
        }
        $line=fgets(STDIN);
        if ($line===false) throw new RuntimeException('terminal');
        return rtrim($line,"\r\n");
    } finally {
        if ($tty && $hide) {exec('stty echo');fwrite(STDERR,"\n");}
    }
}
function createIdentity(PDO $db,string $role,string $email,string $name, bool $rotate=false): void {
    $email=strtolower(trim($email));
    if (!isset(IA_ROLES[$role]) || !filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>190
        || ($role==='super')!==($email===IA_OWNER) || trim($name)==='' || mb_strlen($name)>120) throw new RuntimeException('identity');
    $pw=ask('Νέος κωδικός του λογαριασμού, 15–128 χαρακτήρες',true);
    if (mb_strlen($pw)<15 || mb_strlen($pw)>128 || !hash_equals($pw,ask('Επανάληψη κωδικού',true))) throw new RuntimeException('password');
    $hash=password_hash($pw,PASSWORD_ARGON2ID);
    $secret=$role==='super'?OTPHP\TOTP::generate(null,20)->getSecret():null;
    $sealed=$secret?protectSeed($secret):'';
    transaction($db,function() use($db,$email,$role,$name,$hash,$sealed,$rotate) {
        if ($rotate) {
            $id=value($db,'SELECT id FROM enak_ia_staff WHERE email=? FOR UPDATE',[$email]);
            if (!$id) throw new RuntimeException('identity');
            run($db,'UPDATE enak_ia_staff SET password_hash=?,otp_seed=?,last_otp=0,revision=revision+1 WHERE id=?',[$hash,$sealed,$id]);
        } else {
            run($db,'INSERT INTO enak_ia_staff(name,email,role,password_hash,otp_seed) VALUES(?,?,?,?,?)',[$name,$email,$role,$hash,$sealed]);
            $id=(int)$db->lastInsertId();
        }
        audit($db,null,$rotate?'cli.reset':'cli.create',(int)$id);
    });
    if (!$secret) {
        echo "Ο λογαριασμός χρησιμοποιεί εξαψήφιο κωδικό μέσω email.\n";
        return;
    }
    echo "Πρόσθεσε το κλειδί στην εφαρμογή Authenticator με μη αυτόματη εισαγωγή (TOTP, 6 ψηφία, 30 s). Εμφανίζεται μία φορά.\n";
    echo "TOTP ".$secret."\n";
}
try {
    $cmd=$argv[1]??'status';
    if (!in_array($cmd,['status','setup','staff','reset'],true)) throw new RuntimeException('usage');
    if (!is_file(__DIR__.'/vendor/autoload.php') || !defined('PASSWORD_ARGON2ID')) throw new RuntimeException('dependencies');
    require __DIR__.'/vendor/autoload.php';
    $dir=privateFolder();
    if ($cmd==='setup') {
        if (!file_exists($dir)) mkdir($dir,0700);
        checkPrivate($dir,true);
        if (!file_exists($dir.'/config.json')) {
            $c=['safe_mode'=>true,'db_host'=>trim(ask('Host MySQL [localhost]'))?:'localhost','db_port'=>3306,
                'db_name'=>trim(ask('Όνομα βάσης')),'db_user'=>trim(ask('Χρήστης MySQL')),'db_password'=>ask('Κωδικός MySQL',true)];
            privateWrite($dir.'/config.json',json_encode($c,JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR)."\n");
        }
    }
    $cfg=settings();
    $db=database($cfg);
    if ($cmd==='setup') {
        if (!$cfg['safe_mode']) throw new RuntimeException('safe');
        migrate($db);
        if (!file_exists($dir.'/sessions')) mkdir($dir.'/sessions',0700);
        checkPrivate($dir.'/sessions',true);
        if (!file_exists($dir.'/mfa.key')) {
            if (value($db,'SELECT COUNT(*) FROM enak_ia_staff')) throw new RuntimeException('key');
            privateWrite($dir.'/mfa.key',sodium_crypto_secretbox_keygen());
        }
        if (!value($db,'SELECT COUNT(*) FROM enak_ia_staff WHERE email=?',[IA_OWNER])) createIdentity($db,'super',IA_OWNER,'ILUMA');
    }
    ready($db);
    checkPrivate($dir.'/sessions',true);
    if ($cmd==='staff') {
        if (!in_array($argv[2]??'',['director','office','instructor'],true)) throw new RuntimeException('usage');
        createIdentity($db,$argv[2],$argv[3]??'',$argv[4]??'');
    } elseif ($cmd==='reset') {
        $target=one($db,'SELECT name,role,email FROM enak_ia_staff WHERE email=?',[strtolower($argv[2]??'')]);
        if (!$target) throw new RuntimeException('identity');
        createIdentity($db,$target['role'],$target['email'],$target['name'],true);
    }
    if ($cmd==='status') {
        echo empty($cfg['mail_from'])?"Δεν έχει οριστεί αποστολέας email.\n":"Ο αποστολέας email έχει οριστεί. Έλεγξε την παράδοση με δοκιμαστικό χρήστη.\n";
    }
    echo 'Βάση και σχήμα v'.IA_SCHEMA.' έτοιμα. '.($cfg['safe_mode']?'Safe mode ON. Η είσοδος είναι κλειδωμένη.':'Safe mode OFF. Η είσοδος απαιτεί HTTPS και 2FA.')."\n";
} catch (Throwable $e) {
    $message=match($e->getMessage()) {
        'root'=>'Τοποθέτησε την εφαρμογή κάτω από το public_html.',
        'permissions','write'=>'Έλεγξε διαδρομή, ιδιοκτησία, open_basedir και δικαιώματα 700/600 στο .enak-iluma.',
        'config'=>'Έλεγξε τα πεδία του config.json και τον τοπικό χρήστη MySQL.',
        'dependencies'=>'Απαιτούνται Composer install, PHP 8.3+ και Argon2id.',
        'safe'=>'Ενεργοποίησε πρώτα το safe_mode για εγκατάσταση.',
        'key'=>'Απαιτείται επαναφορά του αρχικού mfa.key από ιδιωτικό αντίγραφο.',
        'schema','conflict'=>'Μη συμβατή έκδοση ή σύγκρουση πινάκων. Σταμάτησε την εγκατάσταση.',
        'identity','owner'=>'Έλεγξε όνομα, ρόλο και email λογαριασμού.',
        'echo'=>'Η PHP δεν μπορεί να κρύψει τον κωδικό. Σε ιδιωτικό SSH εκτέλεσε bash console.sh αντί για php console.php με τα ίδια ορίσματα.',
        'terminal'=>'Η ανάγνωση διακόπηκε. Χρησιμοποίησε ιδιωτικό τερματικό ή ασφαλές stdin.',
        'password'=>'Ο κωδικός πρέπει να ταιριάζει και να έχει 15–128 χαρακτήρες.',
        'usage'=>'status | setup | staff ROLE EMAIL NAME | reset EMAIL',
        default=>'Αποτυχία ελέγχου. Έλεγξε JSON, PHP, σύνδεση, δικαιώματα MySQL και τυχόν διπλές εγγραφές.'
    };
    fwrite(STDERR,$message."\n");exit(1);
}
