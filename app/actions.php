<?php
function handle(string $action):never{
    global $lang,$admin,$slug;
    $ip=hash('sha256',$_SERVER['REMOTE_ADDR'].'|'.($action==='login'?'login':'write').'|'.intdiv(time(),600));
    sql('INSERT INTO limits_log VALUES(?,1,?) ON DUPLICATE KEY UPDATE hits=hits+1',[$ip,time()+600]);
    check(row('SELECT hits FROM limits_log WHERE bucket=?',[$ip])['hits']<=($action==='login'?8:120),'denied');
    if($admin){
        require ROOT.'/app/manage.php';
        manage($action);
        jump('/ilumadmin/?'.http_build_query(array_intersect_key($_GET,array_flip(['tab','q','p','page','locale']))));
    }
    switch($action){
    case 'sample':
        $ref=getText('ref');submitSample($ref);jump(url('order').'?ref='.$ref);
    case 'request':
        $kind=getText('kind');
        check(in_array($kind,['waitlist','business','career','feedback','contact'],true));
        $info=['email'=>localEmail(),'message'=>getText('message',4000)];
        if($kind==='business')$info+=['place'=>getText('place'),'dates'=>getText('dates')];
        if($kind==='waitlist'){
            $info['class']=(int)getText('class');
            joinWaitlist($info,$lang);
            jump(url('contact').'?queued=1');
        }
        $id=token();
        sql("INSERT INTO requests(id,kind,body,created,phase) VALUES(?,?,?,?,'new')",[$id,$kind,seal(encode($info)),time()]);
        jump(url($slug).'?saved=1');
    case 'review':
        $details=['name'=>getText('name'),'email'=>localEmail(),'invoice'=>getText('invoice',180,false)];
        $source=[];
        if(isset($_POST['offer'])){
            $cart=quotePrice(getText('offer'));
            $source['offer']=$cart['offer'];
        }elseif(isset($_POST['book'])){
            $cart=bookPrice(getText('book'));
            $source['book']=$cart['book'];
        }else{
            $source['id']=(int)getText('id');
            $ids=[$source['id']];
            foreach(['beach','aid','pool'] as $c)if(!empty($_POST[$c]))$ids[]=(int)getText($c);
            $cart=price($ids,getText('option',12,false),isset($_POST['discount']));
        }
        $_SESSION['review']=['key'=>token(),'cart'=>$cart,'details'=>$details,'source'=>$source];
        jump(url('review'));
    case 'reserve':
        check(enakSetting('ENAK_ENV')==='local' || sandboxEnabled(),'gateway-disabled');
        $review=$_SESSION['review']??null;
        check($review && getText('terms')==='yes' && hash_equals($review['key'],getText('key')));
        $ref=reserve($review['key'],$review['cart'],$review['details'],$lang);
        $_SESSION['owned'][$ref]=true;
        if(sandboxEnabled()){
            $_SESSION['hpp']=$ref;
            $_SESSION['hpp_lang']=$lang;
            $target=openHosted($ref,sandboxClient(),sandboxAccount(),enakSetting('ENAK_XPAY_HPP_HOST'));
            if($target!==null){
                // Only this redirect response can navigate outside the origin.
                header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
                jump($target);
            }
        }
        jump(url('order').'?ref='.$ref);
    case 'simulate':
        check(enakSetting('ENAK_ENV')==='local','denied');
        $ref=getText('ref');
        check(isset($_SESSION['owned'][$ref]),'denied');
        $p=row('SELECT a.id,p.cents,p.state FROM attempts a JOIN purchases p ON p.ref=a.ref WHERE a.ref=?',[$ref]);
        check($p && $p['state']==='pending');
        $result=getText('result');
        check(in_array($result,['paid','cancelled','failed','timeout'],true));
        settleLocal($p['id'],$p['id'].'-'.$result,$result,$p['cents']);
        jump(url('order').'?ref='.$ref);
    }
    throw new DomainException('invalid');
}
