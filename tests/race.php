<?php
require dirname(__DIR__).'/app/core.php';
require ROOT.'/app/commerce.php';
check(str_ends_with(sql('SELECT DATABASE()')->fetchColumn(),'_test'));
if(isset($argv[1])){
    $cart=price([(int)$argv[1]]);
    echo "ready\n";
    fgets(STDIN);
    try{
        $r=reserve(token(),$cart,['name'=>'Race','email'=>'client@example.test'],'el');
        $attempt=row('SELECT id FROM attempts WHERE ref=?',[$r]);
        echo settleLocal($attempt['id'],token(),'paid',$cart['total'])."\n";
    }catch(DomainException $e){echo $e->getMessage()."\n";}
    exit;
}
sql("INSERT INTO classes(course,starts,capacity,tuition) VALUES('beach',?,1,100)",[date('Y-m-d H:i:s',time()+random_int(100000,50000000))]);
$id=(int)$db->lastInsertId();
foreach([0,1] as $i){
    $process[$i]=proc_open([getenv('TEST_PHP')?:PHP_BINARY,__FILE__,(string)$id],[['pipe','r'],['pipe','w'],STDERR],$streams);
    $io[$i]=$streams;
}
foreach($io as $pair)check(trim(fgets($pair[1]))==='ready');
foreach($io as $pair)fwrite($pair[0],"start\n");
$out=[];
foreach($io as $pair)$out[]=trim(fgets($pair[1]));
sort($out);
foreach($process as $proc)check(proc_close($proc)===0);
check($out===['full','paid']);
check((int)sql('SELECT COUNT(*) FROM students s JOIN holds h ON h.ref=s.ref WHERE h.class_id=?',[$id])->fetchColumn()===1);
echo "Race OK (2 processes, 1 paid)\n";
