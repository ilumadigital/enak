<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/core.php';
require ROOT.'/app/commerce.php';
check(PHP_SAPI==='cli');
$failed=0;
function requirement(string $label,bool $ok):void {
    global $failed;
    if(!$ok)$failed++;
    echo ($ok?'OK   ':'FAIL ').$label.PHP_EOL;
}
requirement('Isolated staging mode',enakSetting('ENAK_ENV')==='staging');
requirement('HTTPS origin',preg_match('~^https://[a-z0-9.-]+$~D',(string)enakSetting('ENAK_ORIGIN'))===1);
requirement('Access wall configured',password_get_info((string)enakSetting('ENAK_STAGE_HASH'))['algo']!==null);
requirement('Runtime dependencies',is_file(ROOT.'/vendor/autoload.php') && defined('PASSWORD_ARGON2ID'));
requirement('Storage outside release with private permissions',is_writable(STORE) && (fileperms(STORE)&0077)===0);
requirement('Database encoding',sql('SELECT @@character_set_connection')->fetchColumn()==='utf8mb4');
requirement('Database transactional tables',!row("SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE' AND engine<>'InnoDB'"));
$ready=(bool)row("SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='migrations'");
foreach(glob(ROOT.'/migrations/*.sql') as $file){
    $record=$ready?row('SELECT checksum FROM migrations WHERE name=?',[basename($file)]):null;
    $ready=$ready && $record && hash_equals($record['checksum'],hash_file('sha256',$file));
}
requirement('Migration checksums',$ready);
if ($ready) {
    requirement('No local fixtures or simulator orders',!row("SELECT 1 FROM migrations WHERE name='local-demo'") &&
        !row("SELECT 1 FROM attempts WHERE provider='local'"));
    requirement('Owner with MFA provisioned',(bool)row("SELECT 1 FROM staff WHERE role_name='owner' AND otp IS NOT NULL"));
}
requirement('Payments disabled or isolated sandbox',!enakSetting('ENAK_PAYMENTS') || sandboxEnabled());
echo "Infrastructure preflight only. No live approval.\n";
exit((int)($failed>0));
