<?php
function manage(string $action): void {
    global $pages;
    switch($action){
    case 'login':
        $staff=row('SELECT * FROM staff WHERE login=?',[getText('login')]);
        check($staff && password_verify(getText('password',512),$staff['digest']) && $staff['otp'],'denied');
        require ROOT.'/vendor/autoload.php';
        $now=time(); $step=intdiv($now,30);
        check(OTPHP\TOTP::create(unseal($staff['otp']))->verify(getText('code'),$now),'denied');
        check(sql('UPDATE staff SET last_step=? WHERE login=? AND last_step<?',[$step,$staff['login'],$step])->rowCount()===1,'denied');
        session_regenerate_id(true);
        $_SESSION=['csrf'=>token(),'last'=>$now,'staff'=>$staff['login'],'role'=>$staff['role_name']];
        audit('login','staff');return;
    case 'logout':
        $_SESSION=[];session_destroy();jump('/ilumadmin/');
    case 'rate':
        $rate=filter_var(getText('value'),FILTER_VALIDATE_INT);
        check($rate!==false);
        saveRate(getText('course'),(int)getText('rev'),$rate);
        return;
    case 'class':
        $fields=[];
        foreach(['id','rev','course','starts','tuition','fee','capacity','venue','instructor','weeks','omit','cutoff','offer_from','offer_until','offer_cents'] as $key){
            $fields[$key]=getText($key,500,false);
        }
        try {
            saveClasses($fields);
        } catch(PDOException $e) {
            if(($e->errorInfo[1]??null)===1062)throw new DomainException('duplicate-class');
            throw $e;
        }
        return;
    case 'media':
        need('content');
        $f=$_FILES['photo']??null;
        check($f && $f['error']===0 && $f['size']<=4000000 && is_uploaded_file($f['tmp_name']));
        $info=getimagesize($f['tmp_name']);
        $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$info['mime']??'']??'';
        check($ext!=='' && $info[0]*$info[1]<=24000000);
        $name=token().'.'.$ext;
        if(!is_dir(STORE.'/media'))mkdir(STORE.'/media',0700);
        check(move_uploaded_file($f['tmp_name'],STORE.'/media/'.$name));
        audit('media',$name);return;
    case 'new-story':newStory();
    case 'content':
        need('content');
        $id=getText('page');$locale=getText('locale');
        check(($id==='home'||isset($pages[$id])) && in_array($locale,['el','en'],true));
        if(str_starts_with($id,'stories/'))check(isset(archivePages($locale,true)[$id]));
        tx(function()use($id,$locale,$pages){
            sql('INSERT INTO pages VALUES(?,?,0,NULL) ON DUPLICATE KEY UPDATE slug=slug',[$id,$locale]);
            $p=row('SELECT * FROM pages WHERE slug=? AND locale=? FOR UPDATE',[$id,$locale]);
            check($p['revision']===(int)getText('rev'),'changed');
            $mode=getText('mode');
            check(in_array($mode,['draft','restore','publish'],true));
            if($mode==='restore'){
                $data=pageData($id,$locale,(int)getText('old'));check((bool)$data);
            }else{
                $data=['title'=>getText('title',240,false),'summary'=>getText('summary',3500,false),'alt'=>getText('alt',240,false),'video'=>getText('video',11,false)];
                $data+=readEditorial($id,$pages);
                if(str_starts_with($id,'stories/')){
                    check($data['title']!=='');
                    $data['article']=getText('article',56000);
                }
                $loop=getText('loop',80,false);
                if($loop){
                    check(preg_match('/^[a-zA-Z0-9_-]+\.mp4$/D',$loop)===1 && is_file(STORE.'/media/'.$loop));
                    $data['loop']=$loop;
                }
                check(!$data['video'] || preg_match('/^[a-zA-Z0-9_-]{11}$/D',$data['video'])===1);
                foreach(['photo','photo0','photo1','photo2','portrait0','portrait1','portrait2','portrait3','portrait4','portrait5'] as $name){
                    $asset=getText($name,80,false);
                    if($asset){
                        check(preg_match('/^[a-zA-Z0-9_-]+\.(jpg|webp|png)$/D',$asset)===1 && is_file(STORE.'/media/'.$asset));
                        $data[$name]=$asset;
                    }
                }
            }
            check(strlen(encode($data))<=65000);
            $rev=$p['revision']+1;
            sql('INSERT INTO versions VALUES(?,?,?,?)',[$id,$locale,$rev,encode($data)]);
            sql('UPDATE pages SET revision=?,published=? WHERE slug=? AND locale=?',[$rev,$mode==='publish'?$rev:$p['published'],$id,$locale]);
            audit('page-'.$mode,$id.'-'.$locale.'-'.$rev);
        });return;
    case 'offer':
        need('requests');
        issueOffer(getText('id'),getText('detail',1500),(int)getText('cents'),(int)strtotime(getText('expires')));return;
    case 'access':check(getText('confirm')==='yes');changeBook(getText('ref'),getText('mode'));return;
    case 'read-sample':downloadSample(getText('id'));
    case 'invite':
        inviteNext((int)getText('class'),getText('request'));return;
    case 'move':
        check(getText('confirm')==='yes' && preg_match('/^(\d+)-(\d+)$/D',getText('destination'),$dest)===1);
        moveStudent(getText('ref'),(int)getText('id'),(int)$dest[1],(int)getText('rev'),(int)$dest[2]);
        return;
    case 'attendance':
        markAttendance(getText('ref'),(int)getText('id'),(int)getText('rev'),(int)getText('previous'),getText('status'));
        return;
    case 'approve':
        need('students');
        $ref=getText('ref');
        tx(function()use($ref){
            $p=row("SELECT * FROM purchases WHERE ref=? AND state='paid' FOR UPDATE",[$ref]);
            check($p && row('SELECT id FROM documents WHERE ref=?',[$ref]) && sql("UPDATE students SET dossier='approved' WHERE ref=? AND dossier='pending'",[$ref])->rowCount()===1);
            foreach(assignedClasses($ref) as $line){
                sql('INSERT INTO grants_private VALUES(?,?,?,0)',[$ref,'course-'.$line['course'],courseExpiry($line)]);
            }
            audit('dossier-approval',$ref);
        });return;
    case 'refund-test':
        need('orders');check(in_array($_SESSION['role'],['owner','finance'],true),'denied');
        $a=row("SELECT a.id,p.cents FROM attempts a JOIN purchases p ON p.ref=a.ref WHERE a.ref=? AND a.provider='local'",[getText('ref')]);
        check($a && getText('confirm')==='yes');
        settleLocal($a['id'],token(),'refunded',$a['cents']);return;
    }
    throw new DomainException('invalid');
}
