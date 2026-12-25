<?php
require dirname(__DIR__).'/app/core.php';
check(in_array($argv[1]??'',['books','eclass'],true) && is_file($argv[2]??''));
$mode=$argv[1];$in=fopen($argv[2],'r');
$names=$mode==='books'?['sku','title','asset','cents']:['ref','course','expires'];
check(fgetcsv($in,0,',','"','')===$names);
$apply=($argv[3]??'')==='--apply';
tx(function()use($in,$mode,$names,$apply){
    $seen=[];$existing=0;
    while($record=fgetcsv($in,0,',','"','')){
        check(count($record)===count($names));$r=array_combine($names,$record);
        if($mode==='books'){
            $key=$r['sku'];$path=STORE.'/books/'.$r['asset'];
            check(preg_match('/^[A-Za-z0-9_-]{2,32}$/D',$key)===1 && preg_match('/^[A-Za-z0-9_-]{1,70}\.pdf$/D',$r['asset'])===1);
            check(strlen($r['title'])<=180 && trim($r['title'])!=='' && preg_match('/^[1-9][0-9]{0,6}$/D',$r['cents'])===1);
            check(is_file($path) && !is_link($path) && (new finfo(FILEINFO_MIME_TYPE))->file($path)==='application/pdf');
            $old=row('SELECT sku FROM books WHERE sku=?',[$key]);
            $query='INSERT INTO books VALUES(?,?,?,?,1)';$args=$record;
        }else{
            check(in_array($r['course'],['beach','aid','pool'],true));
            $key=$r['ref'].'-'.$r['course'];$stamp=strtotime($r['expires']);
            $student=row("SELECT p.snapshot FROM purchases p JOIN students s ON s.ref=p.ref WHERE s.ref=? AND s.dossier='approved' AND p.state='paid'",[$r['ref']]);
            check($stamp>time() && $student && in_array($r['course'],array_column(json_decode($student['snapshot'],true)['lines'],'course'),true));
            $args=[$r['ref'],'course-'.$r['course']];
            $old=row('SELECT ref FROM grants_private WHERE ref=? AND asset=?',$args);
            $args[]=$stamp;$query='INSERT INTO grants_private VALUES(?,?,?,0)';
        }
        check(!isset($seen[$key]));$seen[$key]=1;
        if($old){$existing++;continue;}
        if($apply)sql($query,$args);
    }
    echo ($apply?'Import':'Preview').' · '.count($seen).' rows · '.$existing." unchanged\n";
});
