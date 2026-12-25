<?php
require dirname(__DIR__).'/app/core.php';
$dir=STORE.'/media';
if(!is_dir($dir))mkdir($dir,0700);
$csv=fopen(ROOT.'/docs/media.csv','r');
$headers=fgetcsv($csv,0,',','"','');
$missing=0;
while($line=fgetcsv($csv,0,',','"','')){
    $r=array_combine($headers,$line);
    if(!$r['sha256'])continue;
    $name=$r['name'];
    check(preg_match('/^[A-Za-z0-9_-]+\.(?:jpg|png)$/D',$name)===1);
    $dest=$dir.'/'.$name;
    if(!is_file($dest) && ($argv[1]??'')==='--import'){
        check(isset($argv[2]) && is_dir($argv[2]));
        $file=$argv[2].'/'.$name;
        if(is_file($file)){
            check(hash_file('sha256',$file)===$r['sha256'] && getimagesize($file)!==false);
            $out=fopen($dest,'xb');check((bool)$out);
            $in=fopen($file,'rb');stream_copy_to_stream($in,$out);fclose($in);fclose($out);
        }
    }
    $ok=is_file($dest) && hash_file('sha256',$dest)===$r['sha256'];
    echo $name.($ok?" OK\n":" missing or changed\n");
    if(!$ok)$missing++;
}
exit((int)($missing>0));
