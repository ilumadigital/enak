<?php
require dirname(__DIR__).'/app/core.php';
require ROOT.'/app/commerce.php';
check(str_ends_with(sql('SELECT DATABASE()')->fetchColumn(),'_test'));
function expect(bool $ok):void {if(!$ok) throw new Exception('Failed line '.debug_backtrace()[0]['line']);}
function rejects(callable $fn):void {try{$fn();}catch(DomainException){return;}throw new Exception('Unexpected acceptance');}
function eventFor($r,$state='paid',$event=null,$offset=0){
    $p=row('SELECT a.id,p.cents FROM attempts a JOIN purchases p ON p.ref=a.ref WHERE p.ref=?',[$r]);
    return settleLocal($p['id'],$event??token(),$state,$p['cents']+$offset);
}
$person=['email'=>'demo@example.test','name'=>'Preview'];
function buy($cart,$key=null){global $person;return reserve($key??token(),$cart,$person,'el');}
$ids=[];
foreach(['beach'=>[34000,0],'pool'=>[36000,5000],'aid'=>[8000,0]] as $course=>[$t,$fee]){
    sql('INSERT INTO classes(course,starts,capacity,tuition,fee) VALUES(?,?,1,?,?)',[$course,date('Y-m-d H:i:s',time()+random_int(100000,50000000)),$t,$fee]);
    $ids[]=(int)$db->lastInsertId();
}
[$a,$b,$c]=$ids;
$cart=price([$a]); $key=token(); $r=buy($cart,$key);
expect(buy($cart,$key)===$r);
rejects(fn()=>buy($cart));
rejects(fn()=>eventFor($r,'paid',null,1));
expect(eventFor($r,'timeout')==='pending');
$e=token();
expect(eventFor($r,'paid',$e)==='paid' && eventFor($r,'paid',$e)==='paid');
expect(eventFor($r,'cancelled')==='paid');
sql('UPDATE classes SET tuition=70000,starts=DATE_ADD(starts,INTERVAL 1 DAY) WHERE id=?',[$a]);
expect(row('SELECT cents FROM purchases WHERE ref=?',[$r])['cents']===34000);
expect(eventFor($r,'refunded')==='refunded');
expect(eventFor($r,'paid')==='refunded');
$pool=price([$b],'',true);
expect($pool['total']===30200);
$r=buy($pool);expect(eventFor($r)==='paid');
expect((int)sql('SELECT COUNT(*) FROM outbox WHERE ref=?',[$r])->fetchColumn()===1);
$aid=price([$c],'dual');expect($aid['total']===14000);
$late=buy($aid);sql('UPDATE holds SET expires=0 WHERE ref=?',[$late]);
$new=buy($aid);expect(eventFor($late)==='review');
expect(eventFor($new,'failed')==='failed');
$retry=buy($aid);expect(eventFor($retry)==='paid');
expect(!row('SELECT * FROM students WHERE ref=?',[$late]));
$q=token();sql("INSERT INTO requests(id,kind,phase) VALUES(?,'business','new')",[$q]);
$one=issueOffer($q,'A',10100,time()+900);
$two=issueOffer($q,'B',20100,time()+900);
rejects(fn()=>quotePrice($one));
$quote=buy(quotePrice($two));expect(eventFor($quote)==='paid');
expect(row('SELECT phase FROM requests WHERE id=?',[$q])['phase']==='paid');
rejects(fn()=>quotePrice($two));
echo "Commerce OK\n";
$bundle=price([$a]);$stale=$bundle;
sql('UPDATE classes SET tuition=72000 WHERE id=?',[$a]);
rejects(fn()=>buy($stale));
sql("UPDATE classes SET capacity=2 WHERE id IN (?,?)",[$b,$c]);
$bundle=price([$a,$b,$c]);
$ref=buy($bundle);
expect(sql('SELECT COUNT(*) FROM holds WHERE ref=?',[$ref])->fetchColumn()===3);
expect(eventFor($ref,'cancelled')==='cancelled');
expect(sql("SELECT COUNT(*) FROM holds WHERE ref=? AND phase='released'",[$ref])->fetchColumn()===3);
$q=token();sql("INSERT INTO requests(id,kind,phase) VALUES(?,'business','new')",[$q]);
$id=issueOffer($q,'Test',15000,time()+900);
sql('UPDATE offers SET expires=0 WHERE id=?',[$id]);rejects(fn()=>quotePrice($id));
echo "Bundle, stale price and expired offer OK\n";
require_once ROOT.'/app/XPayGreece.php';
$operation=['operationType'=>'CAPTURE','operationResult'=>'EXECUTED','orderId'=>'TEST01','operationId'=>'TX1','operationCurrency'=>'EUR','operationAmount'=>'30200'];
$transport=function($method,$url,$uuid,$body)use(&$operation){
    expect(str_starts_with($url,'https://xpaysandbox.nexigroup.com/') && strlen($uuid)===36);
    if($method==='POST'){
        expect($body['paymentSession']['amount']==='30200' && $body['order']['currency']==='EUR');
        return ['securityToken'=>'example','hostedPage'=>'https://example.test/'];
    }
    return ['orderStatus'=>['capturedAmount'=>'30200','order'=>['orderId'=>'TEST01','amount'=>'30200','currency'=>'EUR']],'operations'=>[$operation]];
};
$xpay=new XPayGreece($transport,'https://merchant.example.test');
$xpay->begin('TEST01',30200,'el');
rejects(fn()=>$xpay->inspect('TEST01',30200,'example','invalid'));
rejects(fn()=>$xpay->inspect('TEST01',30199,'example','example'));
expect($xpay->inspect('TEST01',30200,'example','example')==='TX1');
$operation['operationResult']='AUTHORIZED';
expect($xpay->inspect('TEST01',30200,'example','example')===null);
echo "Offline XPay Greece fixtures OK\n";
require ROOT.'/app/entitlements.php';
if($book=row('SELECT ref,asset FROM grants_private WHERE asset=?',['test-only.pdf'])){
    $r=$book['ref'];
    $_SESSION['owned'][$r]=true;
    expect(is_file(privateBook($r)));
    sql('UPDATE grants_private SET expires=? WHERE ref=?',[time()-2,$r]);
    rejects(fn()=>privateBook($r));
    echo "Expired download denied\n";
}
