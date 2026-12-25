<?php
declare(strict_types=1);

function field(string $key,int $max=120,bool $required=true): string {
    $s=$_POST[$key]??'';
    if (!is_string($s) || !mb_check_encoding($s) || mb_strlen($s)>$max || ($required && trim($s)===''))
        throw new InvalidInput('Έλεγξε τα υποχρεωτικά πεδία και το μήκος τους.');
    return trim($s);
}
function choice(string $key,array $list): string {
    $s=field($key);
    if (!isset($list[$s])) throw new InvalidInput('Μη έγκυρη επιλογή.');
    return $s;
}
function number(string $key): int {
    $num=filter_var(field($key,10),FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>2147483647]]);
    if (!$num) throw new InvalidInput('Έλεγξε την επιλογή σου.');
    return $num;
}
function dateInput(string $key,bool $withTime=false): ?string {
    $s=field($key,16,$withTime);
    if ($s==='') return null;
    $format=$withTime?'Y-m-d\TH:i':'Y-m-d';
    $date=DateTimeImmutable::createFromFormat('!'.$format,$s);
    if (!$date || $date->format($format)!==$s || $s<'2000' || $s>'2100') throw new InvalidInput('Έλεγξε την ημερομηνία.');
    return $date->format($withTime?'Y-m-d H:i:s':'Y-m-d');
}
function changed(PDOStatement $stmt): void {
    if ($stmt->rowCount()!==1) throw new InvalidInput('Η εγγραφή άλλαξε. Έλεγξέ την και δοκίμασε ξανά.');
}
function assignedLesson(PDO $db,array $u,int $id,bool $lock=false): array {
    $filter=$u['role']==='instructor';
    $row=one($db,'SELECT l.*,c.name,c.track,c.trainer_id FROM enak_ia_lessons l JOIN enak_ia_classes c ON c.id=l.class_id
        WHERE l.id=?'.($filter?' AND c.trainer_id=?':'').($lock?' FOR UPDATE':''),$filter?[$id,$u['id']]:[$id]);
    if (!$row) throw new Denied();
    return $row;
}
function enrol(PDO $db,int $student,int $class): int {
    $capacity=value($db,'SELECT capacity FROM enak_ia_classes WHERE id=? FOR UPDATE',[$class]);
    if (!$capacity || !value($db,'SELECT id FROM enak_ia_students WHERE id=?',[$student])) throw new Denied();
    if (value($db,'SELECT COUNT(*) FROM enak_ia_enrolments WHERE class_id=?',[$class]) >= $capacity) throw new InvalidInput('Το τμήμα έχει συμπληρωθεί.');
    run($db,'INSERT INTO enak_ia_enrolments(student_id,class_id) VALUES(?,?)',[$student,$class]);
    return (int)$db->lastInsertId();
}
function save(PDO $db,string $action): array {
    return transaction($db,function() use($db,$action) {
        $u=currentStaff($db,true);
        if (!$u) throw new Denied();
        $available=pages($u,modules($db,true));
        $page=[
            'lead'=>'leads','follow'=>'leads','student'=>'students','join'=>'students','access'=>'students',
            'course'=>'classes','lesson'=>'classes','assign'=>'classes','marks'=>'attendance',
            'forget'=>'security','resource'=>'classes','unpublish'=>'classes','award'=>'students','revokeAward'=>'students',
            'photo'=>'students','removePhoto'=>'students','reply'=>'inbox','seen'=>'inbox',
            'cmsEntry'=>'articles','cmsMedia'=>'media','receipt'=>'sales','staff'=>'team','module'=>'features'
        ][$action]??'';
        if (!isset($available[$page]) || ($u['role']==='instructor' && !in_array($action,['marks','forget'],true))) throw new Denied();
        $target=0;
        $jump=[];
        $event=$action;
        switch ($action) {
            case 'cmsEntry':
            case 'cmsMedia':
                [$target,$jump]=cmsSave($db,$action);
                break;
            case 'lead':
                $contact=field('contact',190);
                if (!filter_var($contact,FILTER_VALIDATE_EMAIL) && !preg_match('/^\+?[\d ()-]{7,24}$/D',$contact)) throw new InvalidInput('Συμπλήρωσε email ή τηλέφωνο.');
                run($db,'INSERT INTO enak_ia_leads(name,contact,track,follow_up) VALUES(?,?,?,?)',
                    [field('name'),$contact,choice('track',IA_TRACKS),dateInput('follow')]);
                break;
            case 'follow':
                $target=number('id');
                $stage=choice('stage',array_diff_key(IA_STAGES,['won'=>1]));
                changed(run($db,"UPDATE enak_ia_leads SET stage=?,follow_up=?,revision=revision+1 WHERE id=? AND revision=? AND stage<>'won'",
                    [$stage,dateInput('follow'),$target,number('revision')]));
                $event.='.'.$stage;
                break;
            case 'student':
                $email=strtolower(field('email',190));
                if (!filter_var($email,FILTER_VALIDATE_EMAIL)) throw new InvalidInput('Έλεγξε το email.');
                $lead=null;
                if (!empty($_POST['lead'])) {
                    if (!isset($available['leads'])) throw new Denied();
                    $lead=number('lead');
                    changed(run($db,"UPDATE enak_ia_leads SET stage='won',follow_up=NULL,revision=revision+1 WHERE id=? AND revision=? AND stage<>'won'",
                      [$lead,number('revision')]));
                }
                run($db,'INSERT INTO enak_ia_students(name,email,lead_id) VALUES(?,?,?)',[field('name'),$email,$lead]);
                $target=(int)$db->lastInsertId();
                run($db,'INSERT INTO enak_ia_portal(id) VALUES(?)',[$target]);
                if (!empty($_POST['class'])) enrol($db,$target,number('class'));
                $jump=['student'=>$target];
                break;
            case 'join':
                $student=number('student');
                $target=enrol($db,$student,number('class'));
                $jump=['student'=>$student];
                break;
            case 'access':
                $target=number('id');
                $allow=choice('allow',[0=>true,1=>true]);
                changed(run($db,'UPDATE enak_ia_enrolments SET approved=?,revision=revision+1 WHERE id=? AND revision=? AND student_id=?',
                    [$allow,$target,number('revision'),number('student')]));
                $jump=['student'=>number('student')];
                if (!$allow) {
                    run($db,'UPDATE enak_ia_portal SET revision=revision+1 WHERE id=?',[number('student')]);
                    run($db,"DELETE FROM enak_ia_devices WHERE area='student' AND account_id=?",[number('student')]);
                }
                $event.=$allow?'.grant':'.revoke';
                break;
            case 'course':
            case 'assign':
                $trainer=number('trainer');
                if (!value($db,"SELECT id FROM enak_ia_staff WHERE id=? AND active=1 AND role='instructor' FOR UPDATE",[$trainer])) throw new Denied();
                if ($action==='course') {
                    $capacity=number('capacity');
                    if ($capacity>500) throw new InvalidInput('Έως 500 θέσεις ανά τμήμα.');
                    run($db,'INSERT INTO enak_ia_classes(name,track,trainer_id,capacity) VALUES(?,?,?,?)',[field('name',90),choice('track',IA_TRACKS),$trainer,$capacity]);
                    $target=(int)$db->lastInsertId();
                } else {
                    $target=number('class');
                    changed(run($db,'UPDATE enak_ia_classes SET trainer_id=? WHERE id=? AND trainer_id=?',[$trainer,$target,number('previous')]));
                }
                $jump=['class'=>$target];
                break;
            case 'lesson':
                $class=number('class');
                run($db,'INSERT INTO enak_ia_lessons(class_id,starts_at,place) VALUES(?,?,?)',[$class,dateInput('date',true),field('place')]);
                $jump=['class'=>$class];
                break;
            case 'forget':
                $target=number('id');
                forgetDevice($db,$u,$target);
                break;
            case 'resource':
                $class=number('class');
                run($db,'INSERT INTO enak_ia_resources(class_id,title,body) VALUES(?,?,?)',[$class,field('title'),field('body',8000)]);
                $jump=['class'=>$class];
                break;
            case 'unpublish':
                $target=number('id');
                changed(run($db,'UPDATE enak_ia_resources SET active=0 WHERE id=? AND class_id=? AND active=1',[$target,number('class')]));
                $jump=['class'=>number('class')];
                break;
            case 'reply':
            case 'seen':
                $target=number('student');
                if ($action==='reply') run($db,'INSERT INTO enak_ia_messages(student_id,sender_id,body) VALUES(?,?,?)',[$target,$u['id'],field('body',2000)]);
                run($db,'UPDATE enak_ia_messages SET seen=1 WHERE student_id=? AND sender_id IS NULL AND id<=?',[$target,number('last')]);
                $jump=['student'=>$target];
                break;
            case 'photo':
            case 'removePhoto':
                $target=number('student');
                run($db,'UPDATE enak_ia_portal SET photo=? WHERE id=?',[$action==='photo'?readPortrait():null,$target]);
                $jump=['student'=>$target];
                break;
            case 'award':
                $from=dateInput('issued');
                $to=dateInput('expires');
                if (!$from || $from>date('Y-m-d') || ($to && $to<$from)) throw new InvalidInput('Έλεγξε τις ημερομηνίες της άδειας.');
                $enrolment=number('enrolment');
                if (!value($db,'SELECT id FROM enak_ia_enrolments WHERE id=? AND student_id=? AND approved=1 FOR UPDATE',[$enrolment,number('student')])) throw new Denied();
                run($db,'INSERT INTO enak_ia_awards(enrolment_id,title,serial,issuer,issued,expires) VALUES(?,?,?,?,?,?)',
                    [$enrolment,field('title',100),field('serial',64),field('issuer',100),$from,$to]);
                $jump=['student'=>number('student')];
                break;
            case 'revokeAward':
                $target=number('id');
                changed(run($db,'UPDATE enak_ia_awards a JOIN enak_ia_enrolments e ON a.enrolment_id=e.id SET a.active=0 WHERE a.id=? AND e.student_id=? AND a.active=1',[$target,number('student')]));
                $jump=['student'=>number('student')];
                break;
            case 'marks':
                if ($u['role']==='office') throw new Denied();
                $target=number('lesson');
                $lesson=assignedLesson($db,$u,$target,true);
                if ($lesson['starts_at']>date('Y-m-d H:i:s')) throw new InvalidInput('Το μάθημα δεν έχει ξεκινήσει ακόμα.');
                $ids=run($db,'SELECT student_id FROM enak_ia_enrolments WHERE class_id=? FOR UPDATE',[$lesson['class_id']])->fetchAll(PDO::FETCH_COLUMN);
                $marks=$_POST['mark']??[];
                if (!$ids || !is_array($marks) || count($marks)!==count($ids)) throw new InvalidInput('Χρειάζεται μία επιλογή για κάθε μαθητή. Έλεγξε τη λίστα.');
                changed(run($db,'UPDATE enak_ia_lessons SET revision=revision+1 WHERE id=? AND revision=?',[$target,number('revision')]));
                $scores=$_POST['score']??[];
                if (!is_array($scores) || array_diff(array_keys($scores),$ids)) throw new Denied();
                foreach ($ids as $id) {
                    if (array_key_exists($id,$scores)) {
                        $score=$scores[$id];
                        if ($score==='') run($db,'DELETE FROM enak_ia_grades WHERE lesson_id=? AND student_id=?',[$target,$id]);
                        elseif (is_string($score) && preg_match('/^(?:[0-9]{1,2}|100)$/D',$score))
                            run($db,'INSERT INTO enak_ia_grades(lesson_id,student_id,score,actor_id) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE score=?,actor_id=?',
                                [$target,$id,$score,$u['id'],$score,$u['id']]);
                        else throw new InvalidInput('Ο βαθμός πρέπει να είναι ακέραιος από 0 έως 100.');
                    }
                    $mark=$marks[$id]??null;
                    if (!is_string($mark) || !isset(IA_MARKS[$mark])) throw new InvalidInput('Συμπλήρωσε την παρουσία κάθε μαθητή.');
                    run($db,'INSERT INTO enak_ia_marks(lesson_id,student_id,mark,actor_id) VALUES(?,?,?,?)
                        ON DUPLICATE KEY UPDATE mark=?, actor_id=?',[$target,$id,$mark,$u['id'],$mark,$u['id']]);
                }
                $jump=['lesson'=>$target];
                break;
            case 'receipt':
                $amount=str_replace(',','.',field('amount',10));
                if (!preg_match('/^([0-9]{1,6})(?:\.([0-9]{1,2}))?$/D',$amount,$m)) throw new InvalidInput('Έλεγξε το ποσό.');
                $cents=100*(int)$m[1]+(int)str_pad($m[2]??'',2,'0');
                if ($cents<1 || field('confirmed')!=='yes') throw new InvalidInput('Χρειάζεται θετικό ποσό και επιβεβαίωση.');
                run($db,'INSERT INTO enak_ia_receipts(enrolment_id,cents,reference,actor_id) VALUES(?,?,?,?)',
                    [number('enrolment'),$cents,field('reference',64),$u['id']]);
                $target=(int)$db->lastInsertId();
                $item=field('item',100,false);
                $renew=dateInput('renew');
                if ($item!=='' || $renew) run($db,'INSERT INTO enak_ia_purchases(receipt_id,item,renew) VALUES(?,?,?)',[$target,$item?:'Δίδακτρα',$renew]);
                break;
            case 'staff':
                $target=number('id');
                $active=choice('active',[0=>true,1=>true]);
                $roles=$u['role']==='super'?['director','office','instructor']:['office','instructor'];
                $staff=one($db,'SELECT role FROM enak_ia_staff WHERE id=? FOR UPDATE',[$target]);
                if (!$staff || !in_array($staff['role'],$roles,true) || $target===$u['id']) throw new Denied();
                changed(run($db,'UPDATE enak_ia_staff SET active=?,revision=revision+1 WHERE id=? AND revision=?',[$active,$target,number('revision')]));
                $event.=$active?'.enable':'.disable';
                break;
            case 'module':
                $module=choice('module',IA_MODULES);
                $enabled=choice('enabled',[0=>true,1=>true]);
                changed(run($db,'UPDATE enak_ia_features SET enabled=? WHERE module=? AND enabled<>?',[$enabled,$module,$enabled]));
                $event.='.'.$module.($enabled?'.on':'.off');
                break;
            default: throw new Denied();
        }
        audit($db,$u['id'],$event,$target?:(int)$db->lastInsertId());
        return ['p'=>$page]+$jump;
    });
}
