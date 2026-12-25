<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/core.php';
require ROOT.'/app/commerce.php';
check(getenv('ENAK_ENV')==='local' && str_ends_with(sql('SELECT DATABASE()')->fetchColumn(),'_test'));
function refuses(callable $fn):void {
    try{$fn();}catch(DomainException){return;}
    throw new Exception('Expected rejection');
}
$person=['email'=>'gateway@example.test','name'=>'Test'];
sql("INSERT INTO classes(course,starts,capacity,tuition) VALUES('beach',?,6,34500)",[date('Y-m-d H:i:s',time()+random_int(100000,50000000))]);
$class=(int)$db->lastInsertId();
$expired=reserve(token(),price([$class]),$person,'el');
sql('UPDATE holds SET expires=0 WHERE ref=?',[$expired]);
check(expireLocalHolds()===1 && expireLocalHolds()===0);
check(row('SELECT state FROM purchases WHERE ref=?',[$expired])['state']==='expired');

$req=token();
sql("INSERT INTO requests(id,kind,phase) VALUES(?,'business','new')",[$req]);
$id=issueOffer($req,'Test',12000,time()+900);
$ref=reserve(token(),quotePrice($id),$person,'en');
$a=row('SELECT id FROM attempts WHERE ref=?',[$ref]);
settleLocal($a['id'],token(),'failed',12000);
$sub=issueOffer($req,'Revised',12500,time()+900);
check(settleLocal($a['id'],token(),'paid',12000)==='review');
check(quotePrice($sub)['total']===12500);

putenv('ENAK_ENV=staging');
putenv('ENAK_PAYMENTS=xpay-gr-sandbox');
putenv('ENAK_XPAY_SANDBOX_KEY=synthetic-fixture');
putenv('ENAK_XPAY_SANDBOX_TERMINAL=test-terminal');
putenv('ENAK_XPAY_HPP_HOST=gateway.example.test');
$account=sandboxAccount();
$ref=reserve(token(),price([$class]),$person,'el');
$g=gatewayRecord($ref);
check(strlen($g['gateway_ref'])<=27);
refuses(fn()=>settleLocal($g['attempt_id'],token(),'paid',34500));
$posted=0;
$result='AUTHORIZED';
$transport=function($method,$url,$correlation,$body)use(&$posted,&$result,$g){
    if($method==='POST'){
        $posted++;
        check($body['order']['orderId']===$g['gateway_ref'] && $body['order']['amount']==='34500');
        return ['hostedPage'=>'https://gateway.example.test/test','securityToken'=>'fake-token'];
    }
    check(str_ends_with($url,$g['gateway_ref']));
    return ['orderStatus'=>['capturedAmount'=>'34500','order'=>['orderId'=>$g['gateway_ref'],'currency'=>'EUR','amount'=>'34500']],
        'operations'=>[['orderId'=>$g['gateway_ref'],'operationAmount'=>'34500','operationCurrency'=>'EUR',
            'operationResult'=>$result,'operationType'=>'CAPTURE','operationId'=>'test-'.token()]]];
};
$client=new XPayGreece($transport,'https://stage.example.test');
$host='gateway.example.test';
refuses(fn()=>approvedRedirect('https://other.example.test/',$host));
refuses(fn()=>approvedRedirect('http://gateway.example.test/',$host));
refuses(fn()=>openHosted($ref,$client,'wrong',$host));
check(openHosted($ref,$client,$account,$host)===openHosted($ref,$client,$account,$host) && $posted===1);
$notice=['eventId'=>token(),'operation'=>['orderId'=>$g['gateway_ref'],'operationAmount'=>'34500','operationCurrency'=>'EUR'],'securityToken'=>'fake-token'];
refuses(fn()=>receiveNotice(array_replace($notice,['securityToken'=>'wrong']),$account));
refuses(fn()=>receiveNotice($notice,'wrong'));
receiveNotice($notice,$account);
receiveNotice($notice,$account);
check((int)sql('SELECT COUNT(*) FROM gateway_notices WHERE attempt_id=?',[$g['attempt_id']])->fetchColumn()===1);
check(reconcileHosted($ref,$client,$account)==='pending');
check(!row('SELECT ref FROM students WHERE ref=?',[$ref]));
$result='EXECUTED';
check(reconcileHosted($ref,$client,$account)==='paid');
check(reconcileHosted($ref,$client,$account)==='paid');
check(row('SELECT ref FROM students WHERE ref=?',[$ref])!==null);
$failed=reserve(token(),price([$class]),$person,'el');
$count=0;
$offline=new XPayGreece(function()use(&$count){$count++;throw new RuntimeException('Timeout');},'https://stage.example.test');
check(openHosted($failed,$offline,$account,$host)===null);
check(openHosted($failed,$offline,$account,$host)===null && $count===1);
check(gatewayRecord($failed)['phase']==='uncertain');
echo "Offline gateway: HPP, notification, timeout, capture, expiry and quote reissue OK\n";
