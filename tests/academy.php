<?php
// CLI only. No account, host configuration or production data needed.
declare(strict_types=1);
if (PHP_SAPI!=='cli' && !defined('WASM_TEST')) exit;
foreach (['core','actions','views','content','editor'] as $module)
    require __DIR__.'/../ilumadmin/'.$module.'.php';
function verify(bool $condition,string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function rejectInput(callable $fn): void {
    try { $fn(); } catch (InvalidInput $expected) {return;}
    throw new RuntimeException('Invalid content accepted');
}
// Exercise SQL and optimistic revision checks using a disposable database.
// SQLite has no row locks, so concurrency itself must be tested on MySQL.
class GuideTestDb extends PDO {
    public function prepare(string $query,array $options=[]): PDOStatement|false {
        return parent::prepare(str_replace(' FOR UPDATE','',$query),$options);
    }
}
$db=new GuideTestDb('sqlite::memory:');
$db->setAttribute(PDO::ATTR_ERRMODE,PDO::ERRMODE_EXCEPTION);
$db->exec('CREATE TABLE enak_cms_entries(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,target TEXT,lang TEXT,title TEXT,
    posted TEXT,body TEXT,excerpt TEXT,tags TEXT,seo TEXT,live INTEGER,revision INTEGER DEFAULT 1)');
$_SESSION=['csrf'=>'test'];
$catalog=json_decode(file_get_contents(__DIR__.'/../ilumadmin/academy.json'),true,128,JSON_THROW_ON_ERROR);
verify(count($catalog)===count(GUIDE_NAMES),'Missing editor');
verify(str_contains(guidePanel($db,''),'Ενότητες και τιμές'),'Index missing');
foreach ($catalog as $key=>$langs) foreach ($langs as $lang=>$fields) {
    $_GET=['kind'=>'guide','target'=>$key,'lang'=>$lang];
    $_POST=$_GET+['version'=>'0-0/0-0','live'=>'0'];
    foreach ($fields as $i=>[$h,$b]) {
        $_POST["h$i"]=$h;
        $_POST["b$i"]=$b;
    }
    verify(json_decode(guideBody($key,$lang),true)===$fields,'Round trip '.$key);
    verify(str_contains(guidePanel($db,''),'name="b0"'),'Missing guide field');
    transaction($db,fn()=>guideSave($db));
    $versions=guideVersions($db,$key,$lang);
    verify(isset($versions[0]) && !isset($versions[1]),'Draft visibility');
    rejectInput(fn()=>guideSave($db));
    $_POST['version']=guideStamp($versions);
    $_POST['live']='1';
    transaction($db,fn()=>guideSave($db));
    $versions=guideVersions($db,$key,$lang);
    verify(!isset($versions[0]) && isset($versions[1]),'Publish failed');
    $_POST['version']=guideStamp($versions);
    $_POST['live']='0';
    $_POST['b0']=$key==='calendar'?'900,25':'Revised text';
    transaction($db,fn()=>guideSave($db));
    $both=guideVersions($db,$key,$lang);
    verify($both[1]['body']===$versions[1]['body'] && $both[0]['body']!==$both[1]['body'],'Draft overrode published data');
    $_POST['version']=guideStamp($both);
    $_POST['live']='1';
    transaction($db,fn()=>guideSave($db));
    verify(guideVersions($db,$key,$lang)[1]['body']===$both[0]['body'],'Update failed');
    $_POST['b0']='<script>no</script>';
    rejectInput(fn()=>guideBody($key,$lang));
    if ($key==='calendar') {
        $_POST['b0']='680';
        $_POST['b8']='2027-02-29';
        rejectInput(fn()=>guideBody($key,$lang));
    }
}
echo 'PASS '.value($db,'SELECT COUNT(*) FROM enak_cms_entries WHERE live=1')." guide versions, validation, drafts and updates\n";
