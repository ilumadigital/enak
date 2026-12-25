<?php
declare(strict_types=1);

function assignedClasses(string $ref):array
{
    return sql("SELECT c.id,c.course,c.starts,c.revision,COALESCE(t.venue,'') venue,
        a.present,COALESCE(a.revision,0) mark_revision FROM holds h
        JOIN classes c ON c.id=h.class_id LEFT JOIN class_terms t ON c.id=t.class_id
        LEFT JOIN attendance a ON a.ref=h.ref AND a.class_id=h.class_id AND a.revision=(
            SELECT MAX(m.revision) FROM attendance m WHERE m.ref=h.ref AND m.class_id=h.class_id)
        WHERE h.ref=? AND h.phase='booked' ORDER BY c.starts,c.id",[$ref])->fetchAll();
}

function courseExpiry(array $class):int
{
    $days=['beach'=>21,'pool'=>4,'aid'=>1][$class['course']];
    return strtotime('+'.$days.' days',max(time(),strtotime($class['starts'])));
}

function sameTerms(array $snapshot,array $target):bool
{
    foreach($snapshot['lines'] as $line){
        if($line['course']===$target['course'])return $target['tuition']===$line['tuition'] && $target['fee']===$line['fee'];
    }
    return false;
}

function lockEnrollment(string $ref,int $from):array
{
    $p=row("SELECT p.snapshot,p.locale FROM purchases p JOIN students s ON s.ref=p.ref
        WHERE p.ref=? AND p.state='paid' AND s.dossier<>'withdrawn' FOR UPDATE",[$ref]);
    check($p && row("SELECT 1 FROM holds WHERE ref=? AND class_id=? AND phase='booked' FOR UPDATE",[$ref,$from]),'changed');
    return $p;
}

function moveStudent(string $ref,int $from,int $to,int $revision,int $targetRevision):void
{
    need('students');
    check($from!==$to);
    tx(function()use($ref,$from,$to,$revision,$targetRevision){
        $p=lockEnrollment($ref,$from);
        $classes=[];
        foreach([min($from,$to),max($from,$to)] as $id){
            $classes[$id]=row('SELECT * FROM classes WHERE id=? FOR UPDATE',[$id]);
            check((bool)$classes[$id],'changed');
        }
        $old=$classes[$from];
        $new=pricedClass($classes[$to],classTerms($to),time());
        check($new && $old['course']===$new['course'] && strtotime($old['starts'])>time()
            && $old['revision']===$revision && $new['revision']===$targetRevision
            && sameTerms(json_decode($p['snapshot'],true),$new),'changed');
        check(available($new)>0,'full');
        check(!row('SELECT 1 FROM attendance WHERE ref=? AND class_id=?',[$ref,$from]));
        sql("UPDATE holds SET class_id=? WHERE ref=? AND class_id=? AND phase='booked'",[$to,$ref,$from]);
        sql('INSERT INTO class_moves(ref,previous_class,next_class,moved_at,actor) VALUES(?,?,?,?,?)',
            [$ref,$from,$to,time(),$_SESSION['staff']]);
        global $db;
        $sequence=$db->lastInsertId();
        sql('UPDATE grants_private SET expires=? WHERE ref=? AND asset=? AND revoked=0',
            [courseExpiry($new),$ref,'course-'.$new['course']]);
        $subject=$p['locale']==='en'?'New class date':'Αλλαγή τμήματος';
        $body=htmlspecialchars($subject.' · '.$new['starts'].' · Europe/Athens · '.$new['venue'],ENT_QUOTES,'UTF-8');
        sql("INSERT INTO outbox VALUES(?,?,?,'test')",[$ref,'move-'.$sequence,seal(encode([
            'html'=>'<main style="font-family: &quot;Google Sans&quot;, Arial, sans-serif">'.$body.'</main>'
        ]))]);
        audit('move-'.$from.'-'.$to,$ref);
    });
}

function markAttendance(string $ref,int $id,int $revision,int $previous,string $status):void
{
    need('students');
    check(in_array($status,['present','absent'],true));
    tx(function()use($ref,$id,$revision,$previous,$status){
        lockEnrollment($ref,$id);
        $c=row('SELECT * FROM classes WHERE id=? FOR UPDATE',[$id]);
        check($c && $c['revision']===$revision && strtotime($c['starts'])<=time(),'changed');
        $last=(int)sql('SELECT MAX(revision) FROM attendance WHERE ref=? AND class_id=?',[$ref,$id])->fetchColumn();
        check($last===$previous,'changed');
        sql('INSERT INTO attendance VALUES(?,?,?,?,?,?)',[$ref,$id,$last+1,(int)($status==='present'),time(),$_SESSION['staff']]);
        audit('attendance-'.$id.'-'.$status,$ref);
    });
}
