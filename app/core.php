<?php
declare(strict_types=1);

date_default_timezone_set('Europe/Athens');
const ROOT = __DIR__.'/..';
if (PHP_VERSION_ID < 80300 || getenv('ENAK_ENV') !== 'local'
    || (PHP_SAPI !== 'cli' && (PHP_SAPI !== 'cli-server' || !in_array($_SERVER['REMOTE_ADDR'], ['127.0.0.1','::1'],true)))) {
    http_response_code(503);
    exit("ENAK preview disabled\n");
}
if (!preg_match('/^[a-f0-9]{64}$/D',(string)getenv('ENAK_KEY'))) throw new LogicException('ENAK_KEY');
define('STORE',realpath((string)getenv('ENAK_STORAGE')));
if (!getenv('ENAK_STORAGE') || !STORE || str_starts_with(STORE,realpath(ROOT))) throw new LogicException('ENAK_STORAGE');
umask(0077);
$db = new PDO(getenv('ENAK_DSN'),getenv('ENAK_USER'),(string)getenv('ENAK_PASSWORD'),[
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES=>false,PDO::MYSQL_ATTR_MULTI_STATEMENTS=>false
]);
$db->exec('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
function sql(string $q,array $bind=[]): PDOStatement {
    global $db;
    $s=$db->prepare($q);
    $s->execute($bind);
    return $s;
}
function row(string $q,array $args=[]): ?array {return sql($q,$args)->fetch() ?: null;}
function tx(callable $fn): mixed {
    global $db;
    $db->beginTransaction();
    try { $value=$fn(); $db->commit(); return $value; }
    catch (Throwable $e) { $db->rollBack(); throw $e; }
}
function token(): string {return bin2hex(random_bytes(16));}
function encode(mixed $v): string {return json_encode($v,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);}
function seal(string $plain): string {
    $nonce=random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    return base64_encode($nonce.sodium_crypto_secretbox($plain,$nonce,hex2bin(getenv('ENAK_KEY'))));
}
function unseal(string $value): string {
    $bin=base64_decode($value,true);
    $out=sodium_crypto_secretbox_open(substr($bin,24),substr($bin,0,24),hex2bin(getenv('ENAK_KEY')));
    if ($out===false) throw new RuntimeException('Invalid record');
    return $out;
}
function check(bool $ok,string $code='invalid'): void {if (!$ok) throw new DomainException($code);}
function audit(string $action,string $ref): void {
    sql('INSERT INTO history(actor,action_name,ref,at_time) VALUES(?,?,?,?)',[$_SESSION['staff']??'system',$action,$ref,time()]);
}
