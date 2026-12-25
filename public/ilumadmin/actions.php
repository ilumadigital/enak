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
            'receipt'=>'sales','staff'=>'team','module'=>'features'
        ][$action]??'';
        if (!isset($available[$page]) || ($u['role']==='instructor' && $action!=='marks')) throw new Denied();
        $target=0;
        $jump=[];
        $event=$action;
        switch ($action) {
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
            case 'marks':
                $target=number('lesson');
                $lesson=assignedLesson($db,$u,$target,true);
                if ($lesson['starts_at']>date('Y-m-d H:i:s')) throw new InvalidInput('Το μάθημα δεν έχει ξεκινήσει ακόμα.');
                $ids=run($db,'SELECT student_id FROM enak_ia_enrolments WHERE class_id=? FOR UPDATE',[$lesson['class_id']])->fetchAll(PDO::FETCH_COLUMN);
                $marks=$_POST['mark']??[];
                if (!$ids || !is_array($marks) || count($marks)!==count($ids)) throw new InvalidInput('Χρειάζεται μία επιλογή για κάθε μαθητή. Έλεγξε τη λίστα.');
                changed(run($db,'UPDATE enak_ia_lessons SET revision=revision+1 WHERE id=? AND revision=?',[$target,number('revision')]));
                foreach ($ids as $id) {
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
