<?php
declare(strict_types=1);

require_once __DIR__.'/catalogue.php';

require_once __DIR__.'/gateway.php';
require_once __DIR__.'/enrollment.php';
require_once __DIR__.'/waitlist.php';

function available(array $class): int {
    $occupied=sql("SELECT COUNT(*) FROM holds WHERE class_id=? AND (phase='booked' OR (phase='held' AND expires>?))",[$class['id'],time()])->fetchColumn();
    return max(0,$class['capacity']-$occupied);
}

function price(array $ids,string $option='',bool $discount=false,bool $lock=false): array {
    check(!$discount || enakSetting('ENAK_ENV')==='local','denied');
    $ids=array_unique(array_map('intval',$ids));
    sort($ids);
    check(count($ids)>0 && count($ids)<=3);
    $lines=[]; $seen=[];
    foreach($ids as $id){
        $c=row('SELECT * FROM classes WHERE id=?'.($lock?' FOR UPDATE':''),[$id]);
        check((bool)$c,'full');
        $c=pricedClass($c,classTerms($id),time());
        check($c && available($c)>0,'full');
        $kind=$c['course'];
        check(!isset($seen[$kind]));
        $seen[$kind]=true;
        $rate=currentRate($kind,$lock);
        if($kind==='aid' && $option!=='')check($rate['upgrade_cents']>0,'changed');
        $c['rate_revision']=$rate['revision'];
        $extra=($kind==='aid' && in_array($option,['efr','dual'],true)) ? $rate['upgrade_cents'] : 0;
        $cut=$kind==='pool' && $discount ? intdiv($c['tuition']*$rate['discount_percent']+50,100) : 0;
        if($kind==='pool' && $discount)check($rate['discount_percent']>0,'changed');
        $lines[]=$c+['extra'=>$extra,'discount'=>$cut,'total'=>$c['tuition']+$extra-$cut+$c['fee']];
    }
    check(!$discount || isset($seen['pool']));
    check($option==='' || (isset($seen['aid']) && in_array($option,['efr','dual'],true)));
    return ['lines'=>$lines,'option'=>$option,'total'=>array_sum(array_column($lines,'total'))];
}

function quotePrice(string $id,bool $lock=false): array {
    $offer=row('SELECT * FROM offers WHERE id=?'.($lock?' FOR UPDATE':''),[$id]);
    check((bool)$offer,'expired');
    $request=row('SELECT * FROM requests WHERE id=?'.($lock?' FOR UPDATE':''),[$offer['request_id']]);
    check($request['version']===$offer['revision'] && !$offer['accepted'] && $offer['expires']>time(),'expired');
    return ['lines'=>[],'offer'=>$id,'revision'=>$offer['revision'],'detail'=>$offer['detail'],'total'=>$offer['cents']];
}

function reserve(string $key,array $review,array $person,string $lang): string {
    return tx(function()use($key,$review,$person,$lang){
        if($old=row('SELECT ref FROM purchases WHERE request_key=?',[$key])) return $old['ref'];
        check(filter_var($person['email'],FILTER_VALIDATE_EMAIL)!==false && str_ends_with($person['email'],'.test'));
        if(isset($review['offer'])) $cart=quotePrice($review['offer'],true);
        elseif(isset($review['book'])) $cart=bookPrice($review['book'],true);
        else $cart=price(array_column($review['lines'],'id'),$review['option'],array_sum(array_column($review['lines'],'discount'))>0,true);
        check($cart===$review && $cart['total']>0,'changed');
        $ref=token();
        $expires=time()+60*max(1,min(60,(int)(enakSetting('ENAK_HOLD_MINUTES')?:15)));
        sql("INSERT INTO purchases VALUES(?,?,?,?,?,'pending',?,?,?)",[$ref,$key,seal(encode($person)),encode($cart),$cart['total'],time(),$lang,'preview-1']);
        $attempt=token();
        $provider=enakSetting('ENAK_ENV')==='local'?'local':'xpay-test';
        sql("INSERT INTO attempts VALUES(?,?,?,'pending',NULL)",[$attempt,$ref,$provider]);
        if($provider==='xpay-test')prepareGateway($attempt,sandboxAccount());
        foreach($cart['lines'] as $line)
            sql("INSERT INTO holds VALUES(?,?,'held',?)",[$ref,$line['id'],$expires]);
        if(isset($cart['offer'])) sql('UPDATE offers SET accepted=? WHERE id=?',[time(),$cart['offer']]);
        audit('hold',$ref);
        return $ref;
    });
}

function notifyLocal(string $ref,string $kind,array $info): void {
    $purchase=row('SELECT cents,locale,snapshot FROM purchases WHERE ref=?',[$ref]);
    $en=$purchase['locale']==='en';
    $subject=match($kind){
        'paid'=>$en?'Payment confirmed':'Επιβεβαίωση πληρωμής',
        'refund'=>$en?'Test refund':'Δοκιμαστική επιστροφή',
        default=>$en?'Office review required':'Έλεγχος από τη γραμματεία'
    };
    $amount=number_format($purchase['cents']/100,2,$en?'.':',','').' €';
    $body=$subject.' · ENAK '.substr($ref,0,12).' · '.$amount;
    foreach(json_decode($purchase['snapshot'],true)['lines'] as $line)
        $body.="\n".$line['course'].' · '.$line['starts'].' · Europe/Athens';
    $info['html']='<main style="font-family: &quot;Google Sans&quot;, Arial, sans-serif">'.nl2br(htmlspecialchars($body,ENT_QUOTES,'UTF-8')).'</main>';
    sql("INSERT INTO outbox VALUES(?,?,?,'test')",[$ref,$kind,seal(encode($info))]);
}

// Only local synthetic events.
function settleLocal(string $attempt,string $event,string $outcome,int $cents,string $currency='EUR',string $merchant='local'): string {
    check(enakSetting('ENAK_ENV')==='local' && $currency==='EUR' && $merchant==='local');
    check(in_array($outcome,['paid','cancelled','failed','refunded','timeout','expired'],true));
    return recordDecision('local',$attempt,$event,$outcome,$cents,'SIM-'.$attempt);
}

function recordDecision(string $provider,string $attempt,string $event,string $outcome,int $cents,string $transaction): string {
    check(($provider==='local' && enakSetting('ENAK_ENV')==='local') || ($provider==='xpay-test' && $outcome==='paid'));
    return tx(function()use($provider,$attempt,$event,$outcome,$cents,$transaction){
        $a=row("SELECT * FROM attempts WHERE id=? AND provider=? FOR UPDATE",[$attempt,$provider]);
        check((bool)$a);
        $ref=$a['ref'];
        $o=row('SELECT * FROM purchases WHERE ref=? FOR UPDATE',[$ref]);
        check($o['cents']===$cents,'amount');
        $before=$o['state'];
        $replay=row('SELECT attempt,outcome FROM events WHERE event_id=?',[$event]);
        if($replay){
            check($replay['attempt']===$attempt && $replay['outcome']===$outcome,'changed');
            return $before;
        }
        sql('INSERT INTO events VALUES(?,?,?,?)',[$event,$attempt,$outcome,time()]);
        $cart=json_decode($o['snapshot'],true);
        if($before==='refunded'||($outcome!=='refunded' && in_array($before,['paid','review'],true))) return $before;
        $state=$outcome;
        if($state==='timeout' || ($before!=='pending' && !in_array($state,['paid','refunded'],true))) return $before;
        if(in_array($state,['failed','cancelled'],true) && isset($cart['offer'])){
            $q=row('SELECT * FROM offers WHERE id=? FOR UPDATE',[$cart['offer']]);
            sql("UPDATE requests SET phase='failed' WHERE id=? AND version=? AND phase='offer'",[$q['request_id'],$q['revision']]);
        }
        if($state==='refunded'){
            check(in_array($before,['paid','review'],true));
            sql("UPDATE students SET dossier='withdrawn' WHERE ref=?",[$ref]);
            sql("UPDATE grants_private SET revoked=1 WHERE ref=?",[$ref]);
            notifyLocal($ref,'refund',[$cents]);
        }
        if($state==='paid'){
            foreach($cart['lines'] as $line){
                $c=row('SELECT * FROM classes WHERE id=? FOR UPDATE',[$line['id']]);
                $held=row("SELECT 1 FROM holds WHERE ref=? AND class_id=? AND phase='held' AND expires>?",[$ref,$line['id'],time()]);
                if(!$c['active'] || $c['starts']!==$line['starts'] || (!$held && !available($c)) || strtotime($c['starts'])<=time()) $state='review';
            }
            if(isset($cart['offer'])){
                $q=row('SELECT * FROM offers WHERE id=? FOR UPDATE',[$cart['offer']]);
                $r=row('SELECT * FROM requests WHERE id=? FOR UPDATE',[$q['request_id']]);
                if($q['expires']<=time() || $q['revision']!==$r['version'] || $before!=='pending') $state='review';
                else {
                    sql('UPDATE offers SET paid_ref=? WHERE id=?',[$ref,$q['id']]);
                    sql("UPDATE requests SET phase='paid' WHERE id=?",[$r['id']]);
                }
            }
            if($state==='paid' && $cart['lines']) sql("INSERT INTO students VALUES(?,'pending',?)",[$ref,time()]);
            if($state==='paid' && isset($cart['book'])) sql('INSERT INTO grants_private VALUES(?,?,?,0)',[$ref,$cart['file'],time()+86400]);
            notifyLocal($ref,$state,['lang'=>$o['locale'],'snapshot'=>$cart,'amount'=>$cents]);
        }
        sql('UPDATE holds SET phase=? WHERE ref=?',[$state==='paid'?'booked':'released',$ref]);
        sql('UPDATE purchases SET state=? WHERE ref=?',[$state,$ref]);
        sql('UPDATE attempts SET status=?,txn=COALESCE(txn,?) WHERE id=?',[$outcome,$transaction,$attempt]);
        audit($state,$ref);
        return $state;
    });
}

function issueOffer(string $id,string $detail,int $cents,int $expires): string {
    return tx(function()use($id,$detail,$cents,$expires){
        $r=row('SELECT * FROM requests WHERE id=? FOR UPDATE',[$id]);
        check($r && $r['kind']==='business' && $r['phase']!=='paid' && $cents>0 && $expires>time() && $detail!=='');
        check($r['phase']==='failed' || !row('SELECT 1 FROM offers WHERE request_id=? AND revision=? AND accepted IS NOT NULL',[$id,$r['version']]));
        $offer=token();
        sql('INSERT INTO offers VALUES(?,?,?,?,?,?,NULL,NULL)',[$offer,$id,$r['version']+1,$expires,$cents,$detail]);
        sql("UPDATE requests SET phase='offer',version=version+1 WHERE id=?",[$id]);
        audit('offer',$id);
        return $offer;
    });
}
