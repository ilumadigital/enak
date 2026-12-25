<?php
declare(strict_types=1);

function waitingClass(int $classId,bool $lock=false):array
{
    $class=row('SELECT * FROM classes WHERE id=?'.($lock?' FOR UPDATE':''),[$classId]);
    check((bool)$class,'changed');
    $priced=pricedClass($class,classTerms($classId),time());
    check((bool)$priced,'changed');
    return $priced;
}

function joinWaitlist(array $info,string $locale):void
{
    check(in_array($locale,['en','el'],true) && str_ends_with($info['email'],'.test'));
    tx(function()use($info,$locale){
        $id=$info['class'];
        $c=waitingClass($id,true);
        check(available($c)===0,'changed');
        $tag=hash_hmac('sha256','queue|'.$id.'|'.strtolower($info['email']),hex2bin(enakSetting('ENAK_KEY')));
        if(row('SELECT ticket FROM waiting_list WHERE class_id=? AND email_tag=?',[$id,$tag]))return;
        $request=token();
        sql("INSERT INTO requests(id,kind,body,created,phase) VALUES(?,'waitlist',?,?,'new')",
            [$request,seal(encode($info)),time()]);
        sql('INSERT INTO waiting_list(request_id,class_id,email_tag,locale) VALUES(?,?,?,?)',[$request,$id,$tag,$locale]);
        audit('queue-join',$request);
    });
}

function nextWaiting(array $c):?array
{
    $recent=(int)sql('SELECT COUNT(*) FROM waiting_list WHERE class_id=? AND invited_until>?',[$c['id'],time()])->fetchColumn();
    if(available($c)<=$recent)return null;
    return row("SELECT w.* FROM waiting_list w JOIN requests r ON w.request_id=r.id
        WHERE w.class_id=? AND r.phase='new' ORDER BY w.ticket LIMIT 1",[$c['id']]);
}

function inviteNext(int $classId,string $request):void
{
    need('requests');
    tx(function()use($classId,$request){
        $c=waitingClass($classId,true);
        $w=nextWaiting($c);
        check($w && $w['request_id']===$request,'changed');
        $en=$w['locale']==='en';
        $body=($en?'A place opened. Check availability before booking. No place has been reserved.':
            'Άνοιξε θέση. Έλεγξε τη διαθεσιμότητα πριν από την εγγραφή. Η θέση δεν έχει δεσμευτεί.');
        $body.=' · '.$c['starts'].' Europe/Athens · '.($en?'/en':'').'/checkout/?id='.$classId;
        $html='<main style="font-family: &quot;Google Sans&quot;, Arial, sans-serif">'.$body.'</main>';
        sql("INSERT INTO outbox VALUES(?,'availability',?,'test')",[$request,seal(encode(['html'=>$html]))]);
        sql('UPDATE waiting_list SET invited_until=? WHERE request_id=?',[time()+3600,$request]);
        sql("UPDATE requests SET phase='queued' WHERE id=?",[$request]);
        audit('queue-invite',$request);
    });
}
