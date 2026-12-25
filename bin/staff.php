<?php
require dirname(__DIR__).'/app/core.php';
[$script,$name,$role]=$argv;
check(preg_match('/^[a-z0-9_-]{3,48}$/D',$name)===1 && in_array($role,['owner','office','finance','editor','teacher'],true));
$password=rtrim(fgets(STDIN),"\r\n");
check(strlen($password)>=16);
$secret=null;
if (is_file(ROOT.'/vendor/autoload.php')){
    require ROOT.'/vendor/autoload.php';
    $totp=OTPHP\TOTP::create();
    $totp->setLabel($name);
    $secret=seal($totp->getSecret());
    fwrite(STDERR,"Enroll locally: ".$totp->getProvisioningUri()."\n");
} else check(getenv('ENAK_TEST_NO_MFA')==='1','install Composer packages');
sql('INSERT INTO staff(login,digest,role_name,otp) VALUES(?,?,?,?)',[$name,password_hash($password,PASSWORD_ARGON2ID),$role,$secret]);
