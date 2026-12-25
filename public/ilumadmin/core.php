<?php
declare(strict_types=1);

use OTPHP\TOTP;

const IA_SCHEMA = 1;
const IA_OWNER = 'support@iluma.gr';
const IA_ROLES = ['super'=>'ILUMA Super Admin', 'director'=>'Διοίκηση', 'office'=>'Γραμματεία', 'instructor'=>'Εκπαιδευτής'];
const IA_TRACKS = ['beach'=>'Ναυαγοσώστης Ακτής', 'pool'=>'Ναυαγοσώστης Πισίνας', 'aid'=>'Πρώτες Βοήθειες', 'boat'=>'Ταχύπλοο', 'swim'=>'Κολύμβηση'];
const IA_STAGES = ['new'=>'Νέο ενδιαφέρον','contact'=>'Επικοινωνία','offer'=>'Πρόταση','pending'=>'Αναμονή','won'=>'Εγγραφή','lost'=>'Χάθηκε'];
const IA_MARKS = ['present'=>'Παρών','absent'=>'Απουσία','late'=>'Άργησε','excused'=>'Δικαιολ.'];
const IA_MODULES = ['leads'=>'CRM και ενδιαφερόμενοι','sales'=>'Εισπράξεις','attendance'=>'Παρουσιολόγια'];
date_default_timezone_set('Europe/Athens');

final class InvalidInput extends RuntimeException {}
final class Denied extends RuntimeException {}

function privateFolder(): string {
    // The outermost public_html is the trust boundary, even for nested subdomains.
    $path = explode('/public_html/', __DIR__ . '/', 2);
    if (count($path) !== 2 || $path[0] === '') throw new RuntimeException('root');
    $dir = $path[0].'/.enak-iluma';
    if (PHP_SAPI !== 'cli') {
        $doc = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
        if (!$doc || str_starts_with($dir.'/', rtrim($doc,'/').'/')) throw new RuntimeException('root');
    }
    return $dir;
}

function checkPrivate(string $path, bool $dir=false): void {
    if (is_link($path) || (realpath($path) !== $path)
        || ($dir ? !is_dir($path) : !is_file($path))
        || !is_readable($path) || (fileperms($path) & 0077) !== 0
        || (function_exists('posix_geteuid') && fileowner($path) !== posix_geteuid())) {
        throw new RuntimeException('permissions');
    }
}

function settings(): array {
    $dir = privateFolder();
    checkPrivate($dir,true);
    $file = $dir.'/config.json';
    checkPrivate($file);
    $config = json_decode(file_get_contents($file), true, 12, JSON_THROW_ON_ERROR);
    if (!is_array($config) || !is_bool($config['safe_mode'] ?? null)
        || !in_array($config['db_host'] ?? null,['localhost','127.0.0.1'],true)
        || !is_int($config['db_port'] ?? null) || $config['db_port'] < 1 || $config['db_port'] > 65535
        || !is_string($config['db_name'] ?? null) || !preg_match('/\A[a-zA-Z0-9_-]{1,64}\z/', $config['db_name'])
        || !is_string($config['db_user'] ?? null) || trim($config['db_user']) === ''
        || strtolower(trim($config['db_user'])) === 'root'
        || !is_string($config['db_password'] ?? null) || $config['db_password'] === '') {
        throw new RuntimeException('config');
    }
    return $config;
}

function database(#[SensitiveParameter] array $c): PDO {
    $dsn = "mysql:host={$c['db_host']};port={$c['db_port']};dbname={$c['db_name']};charset=utf8mb4";
    $db = new PDO($dsn,$c['db_user'],$c['db_password'], [
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES=>false,
        PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT=>4,
        PDO::MYSQL_ATTR_MULTI_STATEMENTS=>false, PDO::MYSQL_ATTR_LOCAL_INFILE=>false,
    ]);
    $db->exec("SET time_zone='+00:00'");
    return $db;
}

function run(PDO $db,string $sql,array $args=[]): PDOStatement {
    $q=$db->prepare($sql);
    $q->execute($args);
    return $q;
}
function one(PDO $db,string $sql,array $args=[]): ?array {
    return run($db,$sql,$args)->fetch() ?: null;
}
function rows(PDO $db,string $sql,array $args=[]): array {
    return run($db,$sql,$args)->fetchAll();
}
function value(PDO $db,string $sql,array $args=[]): mixed {
    return run($db,$sql,$args)->fetchColumn();
}
function transaction(PDO $db, callable $fn): mixed {
    $db->beginTransaction();
    try {
        $result=$fn();
        $db->commit();
        return $result;
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}
function audit(PDO $db,?int $actor,string $event,int $target=0): void {
    run($db,'INSERT INTO enak_ia_audit(actor_id,event_name,target_id) VALUES(?,?,?)',[$actor,$event,$target]);
}

function masterKey(): string {
    $file=privateFolder().'/mfa.key';
    checkPrivate($file);
    $key=file_get_contents($file);
    if (strlen($key)!==SODIUM_CRYPTO_SECRETBOX_KEYBYTES) throw new RuntimeException('key');
    return $key;
}
function protectSeed(#[SensitiveParameter] string $seed): string {
    $nonce=random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    return base64_encode($nonce.sodium_crypto_secretbox($seed,$nonce,masterKey()));
}
function readSeed(#[SensitiveParameter] string $sealed): string {
    $bytes=base64_decode($sealed,true);
    $n=SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;
    $result=sodium_crypto_secretbox_open(substr($bytes,$n),substr($bytes,0,$n),masterKey());
    if ($result===false) throw new RuntimeException('key');
    return $result;
}
function ready(PDO $db): void {
    if ((int)value($db,'SELECT MAX(version) FROM enak_ia_schema')!==IA_SCHEMA) throw new RuntimeException('schema');
    $owner=value($db,"SELECT otp_seed FROM enak_ia_staff WHERE role='super' AND active=1 AND email=?",[IA_OWNER]);
    if (!$owner) throw new RuntimeException('owner');
    readSeed($owner);
}
function startSession(): void {
    $dir=privateFolder().'/sessions';
    checkPrivate($dir,true);
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    ini_set('session.use_trans_sid','0');
    ini_set('session.gc_maxlifetime','1800');
    ini_set('session.save_handler','files');
    session_name('__Host-ENAKadmin');
    session_save_path($dir);
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','domain'=>'','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    if (!session_start()) throw new RuntimeException('session');
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}
function signOut(): void {
    $_SESSION=[];
    if (session_status()===PHP_SESSION_ACTIVE) {
        session_destroy();
        setcookie(session_name(),'', ['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    }
}
function currentStaff(PDO $db, bool $lock=false): ?array {
    if (!isset($_SESSION['uid'])) return null;
    $staff=one($db,'SELECT id,name,email,role,revision FROM enak_ia_staff WHERE id=? AND active=1'.($lock?' FOR UPDATE':''),[$_SESSION['uid']]);
    if (!$staff || !isset(IA_ROLES[$staff['role']]) || $staff['revision']!==$_SESSION['revision']
        || ($staff['role']==='super' && $staff['email']!==IA_OWNER)
        || time()-$_SESSION['last']>1800 || time()-$_SESSION['start']>28800) {
        signOut();
        throw new Denied();
    }
    $_SESSION['last']=time();
    return $staff;
}

function login(PDO $db,string $email,#[SensitiveParameter] string $password,#[SensitiveParameter] string $otp): bool {
    $email=strtolower(trim($email));
    $now=time();
    $allowed=transaction($db,function() use($db,$email,$now){
        $ok=true;
        foreach (['ip:'.($_SERVER['REMOTE_ADDR']??'')=>35, 'email:'.$email=>8] as $source=>$max) {
            $key=hash_hmac('sha256',$source,masterKey());
            run($db,'INSERT INTO enak_ia_limits(bucket,expires,hits) VALUES(?,?,1)
                ON DUPLICATE KEY UPDATE hits=IF(expires<=?,1,hits+1), expires=IF(expires<=?,?,expires)',
                [$key,$now+900,$now,$now,$now+900]);
            if (value($db,'SELECT hits FROM enak_ia_limits WHERE bucket=?',[$key])>$max) $ok=false;
        }
        if (random_int(1,50)===1) run($db,'DELETE FROM enak_ia_limits WHERE expires<? LIMIT 250',[$now]);
        return $ok;
    });
    if (!$allowed) return false;
    $row=one($db,'SELECT * FROM enak_ia_staff WHERE email=? AND active=1',[$email]);
    $hash=$row['password_hash']??value($db,"SELECT password_hash FROM enak_ia_staff WHERE role='super' LIMIT 1");
    $correct=password_verify($password,$hash);
    if (!$correct || !$row || !preg_match('/\A[0-9]{6}\z/',$otp) || ($row['role']==='super' && $email!==IA_OWNER)) return false;
    $totp=TOTP::createFromSecret(readSeed($row['otp_seed']));
    $counter=intdiv($now,30);
    if (!$totp->verify($otp,$now)) return false;
    $success=transaction($db,function() use($db,$row,$counter) {
        $count=run($db,'UPDATE enak_ia_staff SET last_otp=?,last_login=UTC_TIMESTAMP()
            WHERE id=? AND revision=? AND active=1 AND last_otp<?',[$counter,$row['id'],$row['revision'],$counter])->rowCount();
        if ($count) audit($db,$row['id'],'login');
        return $count===1;
    });
    if (!$success) return false;
    if (!session_regenerate_id(true)) throw new RuntimeException('session');
    $_SESSION=['uid'=>$row['id'],'revision'=>$row['revision'],'start'=>$now,'last'=>$now,'csrf'=>bin2hex(random_bytes(32))];
    return true;
}

function modules(PDO $db,bool $lock=false): array {
    $items=rows($db,'SELECT module,enabled FROM enak_ia_features ORDER BY module'.($lock?' FOR UPDATE':''));
    return array_column($items,'enabled','module');
}
function pages(array $who,array $features): array {
    $role=$who['role'];
    $all=['home'=>'Επισκόπηση'];
    if ($role!=='instructor') {
        if (!empty($features['leads'])) $all['leads']='Ενδιαφερόμενοι';
        $all['students']='Μαθητές';
    }
    $all['classes']='Τμήματα';
    if (!empty($features['attendance'])) $all['attendance']='Παρουσίες';
    if ($role!=='instructor' && !empty($features['sales'])) $all['sales']='Εισπράξεις';
    if (in_array($role,['director','super'],true)) $all['team']='Ομάδα';
    if ($role==='super') $all+=['features'=>'Λειτουργίες','audit'=>'Ιστορικό'];
    return $all;
}
