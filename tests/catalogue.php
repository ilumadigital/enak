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
