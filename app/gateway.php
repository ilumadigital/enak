<?php
declare(strict_types=1);

require_once __DIR__.'/XPayGreece.php';

function sandboxEnabled(): bool
{
    return enakSetting('ENAK_ENV')==='staging' && enakSetting('ENAK_PAYMENTS')==='xpay-gr-sandbox'
        && extension_loaded('curl') && enakSetting('ENAK_XPAY_SANDBOX_KEY')
        && enakSetting('ENAK_XPAY_SANDBOX_TERMINAL') && enakSetting('ENAK_XPAY_HPP_HOST');
}

function sandboxAccount(): string
{
    check(sandboxEnabled(),'gateway-disabled');
    return hash_hmac('sha256','xpay-gr-sandbox|'.enakSetting('ENAK_XPAY_SANDBOX_TERMINAL'),enakSetting('ENAK_XPAY_SANDBOX_KEY'));
}

function sandboxClient(): XPayGreece
{
    check(sandboxEnabled(),'gateway-disabled');
    return new XPayGreece(static function(string $method,string $url,string $uuid,?array $payload): array {
        check(str_starts_with($url,'https://xpaysandbox.nexigroup.com/api/phoenix-0.0/psp/api/v1/orders/'));
        $key=enakSetting('ENAK_XPAY_SANDBOX_KEY');
        check(!preg_match('/[\r\n]/',$key));
        $ch=curl_init($url);
        curl_setopt_array($ch,[
            CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>12,
            CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,
            CURLOPT_HTTPHEADER=>['Accept: application/json','Content-Type: application/json',
                'Correlation-Id: '.$uuid,'X-API-KEY: '.$key]
        ]);
        if($method==='POST') curl_setopt($ch,CURLOPT_POSTFIELDS,encode($payload));
        $raw=curl_exec($ch);
        $code=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
        check(is_string($raw) && $code>=200 && $code<300 && strlen($raw)<1048576,'gateway');
        return json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    },enakSetting('ENAK_ORIGIN'));
}

function approvedRedirect(string $url,string $host): string
{
    $parts=parse_url($url);
    check(is_array($parts) && $host!=='' && ($parts['scheme']??'')==='https'
        && ($parts['host']??null)===$host && ($parts['port']??443)===443
        && !isset($parts['user']) && !isset($parts['pass'])
        && !preg_match('/[\x00-\x20\\\\]/',$url),'gateway');
    return $url;
}

function prepareGateway(string $attempt,string $account): void
{
    sql("INSERT INTO gateway_orders(attempt_id,gateway_ref,account_tag,phase,next_check)
        VALUES(?,?,?,'new',?)",[$attempt,'E'.bin2hex(random_bytes(12)),$account,time()]);
}

function gatewayRecord(string $ref): array
{
    $r=row("SELECT g.*,p.ref,p.state,p.cents,p.locale FROM gateway_orders g
        JOIN attempts a ON a.id=g.attempt_id JOIN purchases p ON p.ref=a.ref
        WHERE a.provider='xpay-test' AND p.ref=?",[$ref]);
    check((bool)$r,'denied');
    return $r;
}

// The one transition out of new happens before I/O. Never repeat an ambiguous POST.
function openHosted(string $ref,XPayGreece $client,string $account,string $host): ?string
{
    $g=gatewayRecord($ref);
    check(hash_equals($g['account_tag'],$account) && $g['state']==='pending','denied');
    if($g['phase']==='ready')return approvedRedirect(unseal($g['redirect_url']),$host);
    if(sql("UPDATE gateway_orders SET phase='starting',next_check=? WHERE attempt_id=? AND phase='new'",
        [time()+60,$g['attempt_id']])->rowCount()!==1)return null;
    try {
        $response=$client->begin($g['gateway_ref'],$g['cents'],$g['locale']);
        $url=approvedRedirect($response['hostedPage'],$host);
        sql("UPDATE gateway_orders SET phase='ready',secret=?,redirect_url=?,next_check=? WHERE attempt_id=?",
            [seal($response['securityToken']),seal($url),time()+30,$g['attempt_id']]);
        return $url;
    } catch (Throwable) {
        sql("UPDATE gateway_orders SET phase='uncertain',next_check=? WHERE attempt_id=?",[time()+60,$g['attempt_id']]);
        audit('hpp-uncertain',$ref);
        return null;
    }
}

function receiveNotice(array $notice,string $account): void
{
    $op=$notice['operation']??null;
    $event=$notice['eventId']??null;
    check(is_array($op) && is_string($event) && strlen($event)<=128 && $event!=='' &&
        is_string($notice['securityToken']??null) && is_string($op['orderId']??null),'denied');
    tx(function()use($op,$notice,$event,$account){
        $g=row("SELECT g.*,p.cents FROM gateway_orders g JOIN attempts a ON a.id=g.attempt_id
            JOIN purchases p ON a.ref=p.ref WHERE g.gateway_ref=? AND a.provider='xpay-test' FOR UPDATE",[$op['orderId']]);
        check($g && $g['secret'] && $g['gateway_ref']===$op['orderId'] && hash_equals($g['account_tag'],$account)
            && hash_equals(unseal($g['secret']),$notice['securityToken']),'denied');
        if(isset($op['operationCurrency']))check($op['operationCurrency']==='EUR','amount');
        if(isset($op['operationAmount']))check($op['operationAmount']===(string)$g['cents'],'amount');
        $key=hash('sha256',$g['attempt_id'].'|'.$event);
        if(row('SELECT 1 FROM gateway_notices WHERE event_key=?',[$key]))return;
        sql('INSERT INTO gateway_notices VALUES(?,?,?)',[$key,$g['attempt_id'],time()]);
        sql('UPDATE gateway_orders SET notified=?,next_check=? WHERE attempt_id=?',[time(),time(),$g['attempt_id']]);
        // This is a wakeup only, never evidence of a successful payment.
    });
}

function reconcileHosted(string $ref,XPayGreece $client,string $account): string
{
    $g=gatewayRecord($ref);
    check(hash_equals($g['account_tag'],$account),'denied');
    if($g['state']!=='pending')return $g['state'];
    check(in_array($g['phase'],['ready','uncertain','starting'],true));
    $id=$g['attempt_id'];
    $operation=$client->fetchCapture($g['gateway_ref'],$g['cents']);
    if($operation===null){
        sql("UPDATE gateway_orders SET checks=checks+1,next_check=? WHERE attempt_id=?", [time()+min(1800,30*(1+intval($g['checks']))),$id]);
        return 'pending';
    }
    $state=recordDecision('xpay-test',$id,'XP-'.hash('sha256',$account.'|'.$operation),'paid',$g['cents'],$operation);
    sql("UPDATE gateway_orders SET phase='settled',redirect_url=NULL WHERE attempt_id=?",[$id]);
    return $state;
}

function expireLocalHolds(): int
{
    check(enakSetting('ENAK_ENV')==='local');
    $count=0;
    $queue=sql("SELECT DISTINCT a.id, p.cents FROM attempts a JOIN purchases p ON p.ref=a.ref
        JOIN holds h ON h.ref=p.ref WHERE p.state='pending' AND a.provider='local'
        AND h.phase='held' AND h.expires<=?",[time()])->fetchAll();
    foreach($queue as $r) {
        if(settleLocal($r['id'],'expired-'.$r['id'],'expired',$r['cents'])==='expired')$count++;
    }
    return $count;
}
