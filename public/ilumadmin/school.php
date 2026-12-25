<?php
declare(strict_types=1);

function readPortrait(): string {
    $file=$_FILES['portrait']??[];
    if (!function_exists('imagecreatefromstring')) throw new InvalidInput('Για φωτογραφίες χρειάζεται ενεργή η επέκταση GD.');
    if (($file['error']??1)!==UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name']) || $file['size']>2097152)
        throw new InvalidInput('Επίλεξε φωτογραφία JPG ή PNG έως 2 MB.');
    $data=file_get_contents($file['tmp_name']);
    $info=@getimagesizefromstring($data);
    if (!$info || !in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG],true) || min($info[0],$info[1])<80 || max($info[0],$info[1])>3200)
        throw new InvalidInput('Χρειάζεται φωτογραφία JPG ή PNG με κάθε πλευρά από 80 έως 3200 px.');
    $src=@imagecreatefromstring($data);
    if (!$src) throw new InvalidInput('Η φωτογραφία δεν διαβάζεται.');
    $size=min($info[0],$info[1]);
    $to=imagecreatetruecolor(320,320);
    imagecopyresampled($to,$src,0,0,intdiv($info[0]-$size,2),intdiv($info[1]-$size,2),320,320,$size,$size);
    ob_start();
    imagejpeg($to,null,87);
    return ob_get_clean();
}
function portrait(?string $photo,string $name): string {
    return $photo?'<img class="portrait" src="data:image/jpeg;base64,'.base64_encode($photo).'" alt="Φωτογραφία μαθητή">':
        '<span class="portrait">'.e(mb_substr($name,0,1)).'</span>';
}
function studentDetails(PDO $db,array $s): string {
    $id=$s['id'];
    $image=value($db,'SELECT photo FROM enak_ia_portal WHERE id=?',[$id]);
    $pic=portrait($image,$s['name']).'<form enctype="multipart/form-data" method="post" class="fields">'.hidden('csrf',$_SESSION['csrf']).
        hidden('action','photo').hidden('student',$id).'<label>Φωτογραφία · JPG ή PNG έως 2 MB<input type="file" name="portrait" required accept="image/jpeg,image/png"></label>'.submit('Αποθήκευση','plain');
    if ($image) $pic.=form('removePhoto',['student'=>$id]).submit('Αφαίρεση φωτογραφίας','link');
    $items=array_column(rows($db,'SELECT e.id,c.name FROM enak_ia_enrolments e JOIN enak_ia_classes c ON c.id=e.class_id WHERE e.student_id=? AND e.approved=1',[$id]),'name','id');
    $out=block('Φάκελος MyENAK',$pic,linkTo('inbox','Επικοινωνία',['student'=>$id]));
    $list=[];
    foreach (rows($db,'SELECT a.* FROM enak_ia_awards a JOIN enak_ia_enrolments e ON a.enrolment_id=e.id WHERE e.student_id=? ORDER BY a.id DESC',[$id]) as $r) {
        $list[]=[e($r['title']),e($r['serial']),fmt($r['expires'],false),
            $r['active']?form('revokeAward',['student'=>$id,'id'=>$r['id']],'confirm').submit('Ανάκληση','plain'):badge('Ανακλήθηκε')];
    }
    $new=$items?form('award',['student'=>$id],'fields').selectField('enrolment','Εγκεκριμένο τμήμα',$items).
        input('title','Τίτλος άδειας ή διάκρισης').input('issuer','Φορέας έκδοσης').input('serial','Αριθμός').input('issued','Έκδοση','date').
        input('expires','Λήξη, αν υπάρχει','date','','').submit('Καταχώριση'):'<p>Ενέκρινε πρώτα ένα τμήμα.</p>';
    return $out.block('Άδειες & διακρίσεις',$new.table(['Τίτλος','Αριθμός','Λήξη','Κατάσταση'],$list));
}
function messageField(string $label,int $limit): string {
    return '<label>'.$label.'<textarea name="body" rows="4" maxlength="'.$limit.'" required></textarea></label>';
}
function resourceView(PDO $db,int $id,bool $editable): string {
    $body=$editable?form('resource',['class'=>$id]).input('title','Τίτλος').messageField('Υλικό ή ανακοίνωση',8000).submit('Δημοσίευση στο MyENAK'):'';
    foreach (rows($db,'SELECT * FROM enak_ia_resources WHERE class_id=? AND active=1 ORDER BY id DESC',[$id]) as $r) {
        $body.='<details><summary>'.e($r['title']).'</summary><p>'.nl2br(e($r['body'])).'</p>'.
            ($editable?form('unpublish',['id'=>$r['id'],'class'=>$id]).submit('Απόσυρση','plain'):'').'</details>';
    }
    return block('Υλικό τμήματος',$body?:'<p>Δεν έχει δημοσιευτεί υλικό.</p>');
}
function conversation(PDO $db,int $student): string {
    $rows=rows($db,'SELECT * FROM enak_ia_messages WHERE student_id=? ORDER BY id DESC LIMIT 100',[$student]);
    $last=$rows[0]['id']??1;
    $body='';
    $unread=false;
    foreach (array_reverse($rows) as $m) {
        $mine=IA_STUDENT? !$m['sender_id'] : (bool)$m['sender_id'];
        if (!$mine && !$m['seen']) $unread=true;
        $body.='<div class="message'.($mine?' mine':'').'"><small>'.($m['sender_id']?'Γραμματεία':'Μαθητής').' · '.fmt($m['created_at'].' UTC').'</small>'.nl2br(e($m['body'])).'</div>';
    }
    $fields=['student'=>$student,'last'=>$last];
    return '<div class="thread">'.($body?:'<p>Δεν υπάρχουν ακόμα μηνύματα.</p>').'</div>'.
        ($unread?form('seen',$fields).submit('Σήμανση ως αναγνωσμένα','link'):'').
        form('reply',$fields).messageField('Νέο μήνυμα',2000).submit('Αποστολή');
}
function inbox(PDO $db,int $offset): string {
    if ($student=getId('student')) {
        $s=one($db,'SELECT name FROM enak_ia_students WHERE id=?',[$student]);
        if (!$s) throw new Denied();
        return block($s['name'],conversation($db,$student),linkTo('inbox','Συνομιλίες'));
    }
    $list=[];
    foreach (rows($db,'SELECT s.id,s.name,MAX(m.created_at) AS recent,SUM(m.seen=0 AND m.sender_id IS NULL) AS unread
        FROM enak_ia_students s JOIN enak_ia_messages m ON m.student_id=s.id GROUP BY s.id,s.name ORDER BY recent DESC LIMIT 25 OFFSET '.$offset) as $r)
        $list[]=[linkTo('inbox',$r['name'],['student'=>$r['id']]),fmt($r['recent'].' UTC'),badge((string)$r['unread'],(bool)$r['unread'])];
    return block('Συνομιλίες MyENAK',table(['Μαθητής','Τελευταίο μήνυμα','Αδιάβαστα'],$list).moreRows('inbox',25,$offset,count($list)));
}
function roleOverview(PDO $db,array $u,array $nav): string {
    $role=$u['role'];
    if ($role==='instructor' && isset($nav['attendance'])) {
        $due=rows($db,'SELECT l.*,c.name,c.track FROM enak_ia_lessons l JOIN enak_ia_classes c ON c.id=l.class_id
            WHERE c.trainer_id=? AND l.revision=1 AND l.starts_at<=? ORDER BY l.starts_at DESC LIMIT 5',[$u['id'],date('Y-m-d H:i:s')]);
        return $due?block('Εκκρεμή παρουσιολόγια',agenda($due,$nav)):'';
    }
    if ($role==='office') {
        $due=(int)value($db,'SELECT COUNT(*) FROM enak_ia_messages WHERE sender_id IS NULL AND seen=0');
        return block('Γραμματεία',linkTo('inbox','Μηνύματα μαθητών · '.$due.' αδιάβαστα').' · '.linkTo('students','Νέα εγγραφή'));
    }
    if (isset($nav['team'])) {
        $n=(int)value($db,'SELECT COUNT(*) FROM enak_ia_staff WHERE active=1');
        $bar=linkTo('team',$n.' ενεργοί λογαριασμοί');
        if (isset($nav['features'])) $bar.=' · '.linkTo('features','Λειτουργίες').' · '.linkTo('audit','Ιστορικό');
        $lines=[];
        if (isset($nav['sales'])) foreach (rows($db,'SELECT c.name,COUNT(*) AS n,SUM(r.cents) AS total FROM enak_ia_receipts r JOIN enak_ia_enrolments e ON e.id=r.enrolment_id JOIN enak_ia_classes c ON c.id=e.class_id WHERE r.created_at>=? GROUP BY c.id,c.name ORDER BY total DESC LIMIT 6',[gmdate('Y-m-d H:i:s',strtotime(date('Y-m-01').' 00:00'))]) as $r)
            $lines[]=[e($r['name']),$r['n'],euros((int)$r['total'])];
        return block('Διοίκηση',$bar.($lines?table(['Τμήμα','Πληρωμές','Σύνολο μήνα'],$lines):''));
    }
    return '';
}
