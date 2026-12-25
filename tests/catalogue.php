<?php
declare(strict_types=1);

require dirname(__DIR__).'/app/core.php';
$lang="el";
require ROOT.'/app/content.php';
require ROOT.'/app/commerce.php';
check(str_ends_with(sql('SELECT DATABASE()')->fetchColumn(),'_test'));
function blocked(callable $run): void {
    try { $run(); } catch (DomainException $e) {return;}
    throw new Exception('Expected rejection');
}
$base=strtotime('+5 years Monday 11:15');
$fmt=fn($stamp)=>date('Y-m-d\TH:i',$stamp);
$plan=[
    'id'=>0,'rev'=>0,'course'=>'pool','starts'=>$fmt($base),'weeks'=>3,
    'capacity'=>4,'tuition'=>36000,'fee'=>5000,'instructor'=>'TEST','venue'=>'Pool A',
    'cutoff'=>$fmt(strtotime('-1 day',$base)),
    'omit'=>date('Y-m-d',strtotime('+1 week',$base)),
    'offer_from'=>$fmt(time()-3600),'offer_until'=>$fmt(time()+3600),'offer_cents'=>30000
];
$_SESSION=['role'=>'editor'];
blocked(fn()=>saveClasses($plan));
blocked(fn()=>saveRate('pool',0,20));
$_SESSION=['role'=>'office'];
[$a,$b]=saveClasses($plan);
check(strtotime(row('SELECT starts FROM classes WHERE id=?',[$b])['starts'])===strtotime('+2 weeks',$base));
check(classTerms($b)['cutoff']===strtotime('+2 weeks -1 day',$base));
$earlier=$plan;
$earlier['starts']=$fmt(strtotime('-1 week',$base));
$earlier['cutoff']='';
blocked(fn()=>saveClasses($earlier));
check(!row('SELECT id FROM classes WHERE starts=?',[date('Y-m-d H:i:s',strtotime('-1 week',$base))]));
$initial=currentRate('pool')['revision'];
$stale=price([$a],'',true);
check($stale['total']===26000);
saveRate('pool',$initial,20);
blocked(fn()=>saveRate('pool',$initial,15));
blocked(fn()=>reserve(token(),$stale,['email'=>'x@example.test'],'el'));
check(price([$a],'',true)['total']===29000);
$plan['id']=$a;$plan['rev']=1;$plan['offer_until']=$fmt(time()-60);
saveClasses($plan);
check(price([$a])['total']===41000);
blocked(fn()=>saveClasses($plan));
$plan['rev']=2;$plan['cutoff']=$fmt(time()-60);
saveClasses($plan);
blocked(fn()=>price([$a]));
check(!in_array($a,array_column(catalogue(),'id'),true));
check((int)sql('SELECT COUNT(*) FROM class_versions WHERE class_id=?',[$a])->fetchColumn()===3);
saveRate('pool',$initial+1,30);
echo "Catalogue versions, expiry, stale quote, series rollback, permissions OK\n";

$_SESSION=['staff'=>'test','role'=>'office'];
$ids=[];
foreach([10000,10000,11000,10000] as $i=>$amount){
    sql("INSERT INTO classes(course,starts,capacity,tuition) VALUES('beach',?,1,?)",
        [date('Y-m-d H:i:s',strtotime('+'.($i+10).' weeks',$base)),$amount]);
    $ids[]=(int)$db->lastInsertId();
}
[$a,$b,$c,$d]=$ids;
$purchase=reserve(token(),price([$a]),['email'=>'member@example.test'],'en');
$attempt=row('SELECT * FROM attempts WHERE ref=?',[$purchase]);
settleLocal($attempt['id'],token(),'paid',10000);
$initial=row('SELECT * FROM purchases WHERE ref=?',[$purchase]);
$other=reserve(token(),price([$d]),['email'=>'another@example.test'],'en');
$_SESSION['role']='editor';
blocked(fn()=>moveStudent($purchase,$a,$b,1,1));
$_SESSION['role']='office';
blocked(fn()=>moveStudent($purchase,$a,$c,1,1));
blocked(fn()=>moveStudent($purchase,$a,$d,1,1));
blocked(fn()=>moveStudent($purchase,$a,$b,1,2));
blocked(fn()=>markAttendance($purchase,$a,1,0,'present'));
check(assignedClasses($purchase)[0]['id']===$a);
sql("INSERT INTO grants_private VALUES(?,'course-beach',?,0)",[$purchase,time()+3600]);
moveStudent($purchase,$a,$b,1,1);
blocked(fn()=>moveStudent($purchase,$a,$b,1,1));
check(row('SELECT * FROM purchases WHERE ref=?',[$purchase])===$initial);
check(row('SELECT expires FROM grants_private WHERE ref=?',[$purchase])['expires']===courseExpiry(assignedClasses($purchase)[0]));
check(assignedClasses($purchase)[0]['id']===$b && price([$a])['total']===10000);
blocked(fn()=>price([$b]));
sql('UPDATE classes SET starts=? WHERE id=?',[date('Y-m-d H:i:s',time()-3600),$b]);
markAttendance($purchase,$b,1,0,'absent');
blocked(fn()=>markAttendance($purchase,$b,1,0,'present'));
markAttendance($purchase,$b,1,1,'present');
check(assignedClasses($purchase)[0]['present']===1);
check(sql('SELECT COUNT(*) FROM attendance WHERE ref=?',[$purchase])->fetchColumn()===2);
settleLocal($attempt['id'],token(),'refunded',10000);
blocked(fn()=>markAttendance($purchase,$b,1,2,'absent'));
check(!assignedClasses($purchase));
echo "Transfer, grant expiry, frozen receipt, attendance and refund OK\n";
$first=['class'=>$d,'email'=>'first@example.test','message'=>'Test'];
joinWaitlist($first,'en');
joinWaitlist($first,'en');
joinWaitlist(['class'=>$d,'email'=>'second@example.test','message'=>'Test'],'el');
blocked(fn()=>joinWaitlist(['class'=>$a,'email'=>'free@example.test'],'el'));
$list=sql('SELECT request_id FROM waiting_list WHERE class_id=? ORDER BY ticket',[$d])->fetchAll(PDO::FETCH_COLUMN);
check(count($list)===2);
blocked(fn()=>inviteNext($d,$list[0]));
$attempt=row('SELECT * FROM attempts WHERE ref=?',[$other]);
settleLocal($attempt['id'],token(),'cancelled',10000);
blocked(fn()=>inviteNext($d,$list[1]));
$_SESSION['role']='teacher';
blocked(fn()=>inviteNext($d,$list[0]));
$_SESSION['role']='office';
inviteNext($d,$list[0]);
blocked(fn()=>inviteNext($d,$list[0]));
blocked(fn()=>inviteNext($d,$list[1]));
check(available(waitingClass($d))===1);
check(str_contains(unseal(row('SELECT payload FROM outbox WHERE ref=?',[$list[0]])['payload']),'A place opened'));
sql('UPDATE waiting_list SET invited_until=0 WHERE request_id=?',[$list[0]]);
inviteNext($d,$list[1]);
echo "Waitlist order, deduplication, cooldown, capacity and roles OK\n";
