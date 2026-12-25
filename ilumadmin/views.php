<?php
declare(strict_types=1);

function e(mixed $v): string {return htmlspecialchars((string)$v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function url(string $p,array $extra=[]): string {return '/ilumadmin/?'.e(http_build_query(['p'=>$p]+$extra));}
function linkTo(string $page,string $label,array $extra=[]): string {
    return '<a class="link" href="'.url($page,$extra).'">'.e($label).'</a>';
}
function getId(string $field): int {return max(0,(int)filter_var($_GET[$field]??0,FILTER_VALIDATE_INT));}
function euros(int $c): string {return number_format($c/100,2,',','.').' €';}
function fmt(?string $date,bool $time=true): string {
    return $date?date($time?'d/m/Y · H:i':'d/m/Y',strtotime($date)):'—';
}
function badge(string $label,bool $active=false): string {
    return '<span class="badge'.($active?' on':'').'">'.e($label).'</span>';
}
function hidden(string $k,mixed $v): string {
    return '<input type="hidden" name="'.e($k).'" value="'.e($v).'">';
}
function form(string $action,array $fields=[],string $css=''): string {
    $out='<form method="post" class="'.$css.'">'.hidden('csrf',$_SESSION['csrf']).hidden('action',$action);
    foreach ($fields as $k=>$v) $out.=hidden($k,$v);
    return $out;
}
function submit(string $text,string $class='button'): string {
    return '<button class="'.$class.'">'.e($text).'</button></form>';
}
function input(string $k,string $label,string $type='text',mixed $v='',string $attr='required'): string {
    return '<label>'.e($label).'<input type="'.$type.'" name="'.$k.'" value="'.e($v).'" '.$attr.'></label>';
}
function selectField(string $key,string $label,array $options,mixed $selected='',bool $required=true): string {
    $s='<label>'.e($label).'<select name="'.$key.'" '.($required?'required':'').'><option value="">'.($required?'Επιλογή':'Χωρίς τμήμα').'</option>';
    foreach ($options as $id=>$title) $s.='<option value="'.e($id).'" '.((string)$id===(string)$selected?'selected':'').'>'.e($title).'</option>';
    return $s.'</select></label>';
}
function block(string $title,string $content,string $right=''): string {
    return '<section class="block"><div class="section"><h2>'.e($title).'</h2>'.$right.'</div>'.$content.'</section>';
}
function table(array $titles,array $data,string $empty='Δεν υπάρχουν ακόμα εγγραφές.'): string {
    if (!$data) return '<p class="empty">'.e($empty).'</p>';
    $s='<table><thead><tr>';
    foreach($titles as $t) $s.='<th>'.e($t).'</th>';
    $s.='</tr></thead><tbody>';
    foreach($data as $row) {
        $s.='<tr>';
        foreach($row as $k=>$v) $s.='<td data-label="'.e($titles[$k]).'">'.$v.'</td>';
        $s.='</tr>';
    }
    return $s.'</tbody></table>';
}
function moreRows(string $page,int $limit,int $offset,int $count): string {
    $s='<div class="pager">';
    if ($offset) $s.=linkTo($page,'Προηγούμενα',['from'=>max(0,$offset-$limit)]);
    if ($count===$limit) $s.=linkTo($page,'Επόμενα',['from'=>$offset+$limit]);
    return $s.'</div>';
}
function classes(PDO $db,array $u): array {
    $staff=$u['role']==='instructor';
    return rows($db,'SELECT c.*, s.name AS trainer, (SELECT count(*) FROM enak_ia_enrolments e WHERE e.class_id=c.id) AS seats
        FROM enak_ia_classes c JOIN enak_ia_staff s ON c.trainer_id=s.id '.($staff?'WHERE c.trainer_id=? ':'').'ORDER BY c.id DESC',$staff?[$u['id']]:[]);
}
function lessons(PDO $db,array $u,int $class=0,bool $upcoming=false,int $offset=0): array {
    $args=[];$where=' WHERE 1=1 ';
    if ($u['role']==='instructor') {$where.='AND c.trainer_id=? ';$args[]=$u['id'];}
    if ($class) {$where.='AND c.id=? ';$args[]=$class;}
    if ($upcoming) {$where.='AND l.starts_at>=? ';$args[]=date('Y-m-d').' 00:00:00';}
    $order=$upcoming?' ASC LIMIT 6':' DESC LIMIT 25 OFFSET '.(int)$offset;
    return rows($db,'SELECT l.*, c.name, c.track FROM enak_ia_lessons l JOIN enak_ia_classes c ON c.id=l.class_id'.$where.'ORDER BY l.starts_at'.$order,$args);
}
function agenda(array $lessons,array $nav): string {
    $out=[];
    foreach($lessons as $l) {
        $out[]=[fmt($l['starts_at']),'<strong>'.e($l['name']).'</strong><small>'.e($l['place']).'</small>',
            isset($nav['attendance'])?linkTo('attendance',$l['revision']>1?'Καταχωρίστηκε':'Παρουσίες',['lesson'=>$l['id']]):e(IA_TRACKS[$l['track']])];
    }
    return table(['Ημερομηνία','Τμήμα','Μάθημα'],$out,'Δεν υπάρχουν προγραμματισμένα μαθήματα.');
}
require __DIR__.'/screens.php';
function dashboard(PDO $db,array $u,array $nav): string {
    $trainer=$u['role']==='instructor';
    $cards=[];
    if ($trainer) {
        $cards[]=['classes','Τμήματά μου',count(classes($db,$u))];
        $cards[]=['classes','Μαθητές',value($db,'SELECT COUNT(DISTINCT e.student_id) FROM enak_ia_enrolments e JOIN enak_ia_classes c ON e.class_id=c.id WHERE c.trainer_id=?',[$u['id']])];
        $cards[]=['classes','Μαθήματα σήμερα',value($db,'SELECT COUNT(*) FROM enak_ia_lessons l JOIN enak_ia_classes c ON c.id=l.class_id WHERE c.trainer_id=? AND DATE(l.starts_at)=?',[$u['id'],date('Y-m-d')])];
    } else {
        $cards[]=['students','Μαθητές',value($db,'SELECT COUNT(*) FROM enak_ia_students')];
        $cards[]=['students','Αναμονή έγκρισης',value($db,'SELECT COUNT(*) FROM enak_ia_enrolments WHERE approved=0')];
        if (isset($nav['leads'])) $cards[]=['leads','Ανοιχτά leads',value($db,"SELECT COUNT(*) FROM enak_ia_leads WHERE stage NOT IN ('lost','won')")];
        if ($u['role']==='office') $cards[]=['inbox','Νέα μηνύματα',value($db,'SELECT COUNT(*) FROM enak_ia_messages WHERE sender_id IS NULL AND seen=0')];
        elseif (isset($nav['sales'])) $cards[]=['sales','Εισπράξεις μήνα',euros((int)value($db,'SELECT SUM(cents) FROM enak_ia_receipts WHERE created_at>=?',[gmdate('Y-m-d H:i:s',strtotime(date('Y-m-01').' 00:00'))]))];
    }
    $s='<div class="metrics">';
    foreach ($cards as [$page,$label,$amount]) $s.='<a href="'.url($page).'"><span>'.e($label).'</span><b>'.e($amount).'</b></a>';
    $s.='</div>'.roleOverview($db,$u,$nav).'<div class="grid">'.block('Πρόγραμμα',agenda(lessons($db,$u,0,true),$nav),linkTo('classes','Τμήματα'));
    if (isset($nav['leads'])) {
        $counts=array_column(rows($db,'SELECT stage, COUNT(*) AS n FROM enak_ia_leads GROUP BY stage'),'n','stage');
        $list='';
        foreach (IA_STAGES as $key=>$name) $list.='<div class="bar"><span>'.$name.'</span><meter min="0" max="'.max([1,...array_values($counts)]).'" value="'.($counts[$key]??0).'"></meter><b>'.($counts[$key]??0).'</b></div>';
        $s.=block('Πορεία leads',$list,linkTo('leads','CRM'));
    } else {
        $list='';
        foreach(classes($db,$u) as $c) $list.='<div class="bar">'.linkTo('classes',$c['name'],['class'=>$c['id']]).'<meter max="'.$c['capacity'].'" value="'.$c['seats'].'"></meter><b>'.$c['seats'].'/'.$c['capacity'].'</b></div>';
        $s.=block('Πληρότητα',$list?:'<p>Δεν υπάρχουν τμήματα.</p>');
    }
    $s.='</div>';
    if (!$trainer) {
        $list=[];
        foreach(rows($db,'SELECT s.id,s.name,c.name AS course FROM enak_ia_enrolments e JOIN enak_ia_students s ON s.id=e.student_id JOIN enak_ia_classes c ON c.id=e.class_id WHERE approved=0 ORDER BY e.id LIMIT 8') as $r)
            $list[]=[e($r['name']),e($r['course']),linkTo('students','Έλεγχος',['student'=>$r['id']])];
        $s.=block('Αιτήματα πρόσβασης',table(['Μαθητής','Τμήμα','Φάκελος'],$list,'Δεν υπάρχουν εκκρεμή αιτήματα.'));
    }
    return $s;
}
function leadsView(PDO $db,int $offset): string {
    $s=block('Νέο ενδιαφέρον',form('lead',[],'fields').input('name','Ονοματεπώνυμο').input('contact','Τηλέφωνο ή email').
        selectField('track','Σχολή',IA_TRACKS).input('follow','Επόμενη επαφή','date','','').submit('Προσθήκη'));
    $list=[];
    foreach(rows($db,"SELECT * FROM enak_ia_leads ORDER BY stage IN ('won','lost'), follow_up IS NULL, follow_up, id DESC LIMIT 25 OFFSET ".$offset) as $l) {
        $won=$l['stage']==='won';
        $next=$won?badge('Εγγραφή',true):form('follow',['id'=>$l['id'],'revision'=>$l['revision']],'fields').
            selectField('stage','Στάδιο',array_diff_key(IA_STAGES,['won'=>1]),$l['stage']).input('follow','Επόμενη επαφή','date',$l['follow_up'],'').submit('Ενημέρωση','plain');
        $list[]=['<strong>'.e($l['name']).'</strong><small>'.e($l['contact']).'</small>',IA_TRACKS[$l['track']],$next,$won?'':linkTo('students','Εγγραφή',['lead'=>$l['id']])];
    }
    return $s.block('Επικοινωνίες',table(['Ενδιαφερόμενος','Σχολή','Παρακολούθηση','Ενέργεια'],$list).moreRows('leads',25,$offset,count($list)));
}
function studentsView(PDO $db,array $u,array $nav,int $offset): string {
    $items=array_column(classes($db,$u),'name','id');
    if ($id=getId('student')) {
        $student=one($db,'SELECT * FROM enak_ia_students WHERE id=?',[$id]);
        if (!$student) throw new Denied();
        $s=block($student['name'],'<p>'.e($student['email']).'</p>'.form('join',['student'=>$id],'fields').selectField('class','Προσθήκη σε τμήμα',$items).submit('Εγγραφή'),linkTo('students','Όλοι οι μαθητές'));
        $list=[];
        foreach(rows($db,'SELECT e.*,c.name,c.track FROM enak_ia_enrolments e JOIN enak_ia_classes c ON c.id=e.class_id WHERE e.student_id=?',[$id]) as $r) {
            $list[]=[e($r['name']),IA_TRACKS[$r['track']],badge($r['approved']?'Εγκεκριμένο':'Εκκρεμεί',(bool)$r['approved']),
                form('access',['id'=>$r['id'],'student'=>$id,'allow'=>1-$r['approved'],'revision'=>$r['revision']]).submit($r['approved']?'Ανάκληση':'Έγκριση','plain')];
        }
        $s.=block('Πρόσβαση MyENAK','<p>Η έγκριση ανοίγει το συγκεκριμένο τμήμα στον μαθητή. Για πρώτη είσοδο ορίζει κωδικό με το email εγγραφής.</p>'.table(['Τμήμα','Σχολή','Κατάσταση','Ενέργεια'],$list));
        if(isset($nav['attendance'])){
            $marks=[];
            foreach(rows($db,'SELECT c.name,l.starts_at,m.mark,g.score FROM enak_ia_marks m LEFT JOIN enak_ia_grades g ON g.lesson_id=m.lesson_id AND g.student_id=m.student_id JOIN enak_ia_lessons l ON l.id=m.lesson_id JOIN enak_ia_classes c ON c.id=l.class_id WHERE m.student_id=? ORDER BY l.starts_at DESC LIMIT 30',[$id]) as $row)
                $marks[]=[e($row['name']),fmt($row['starts_at']),IA_MARKS[$row['mark']],$row['score']??'—'];
            $s.=block('Πρόσφατες παρουσίες',table(['Τμήμα','Ημερομηνία','Κατάσταση','Βαθμός / 100'],$marks));
        }
        return $s.studentDetails($db,$student);
    }
    $lead=null;
    if (getId('lead') && isset($nav['leads'])) $lead=one($db,"SELECT * FROM enak_ia_leads WHERE id=? AND stage<>'won'",[getId('lead')]);
    $email=filter_var($lead['contact']??'',FILTER_VALIDATE_EMAIL)?:'';
    $s=block($lead?'Εγγραφή από CRM':'Νέος μαθητής',form('student',$lead?['lead'=>$lead['id'],'revision'=>$lead['revision']]:[],'fields').
        input('name','Ονοματεπώνυμο','text',$lead['name']??'').input('email','Email','email',$email).selectField('class','Τμήμα',$items,'',false).submit('Αποθήκευση'));
    $list=rows($db,'SELECT s.*,(SELECT COUNT(*) FROM enak_ia_enrolments e WHERE e.student_id=s.id) AS n FROM enak_ia_students s ORDER BY s.id DESC LIMIT 25 OFFSET '.$offset);
    $lines=[];
    foreach($list as $r) $lines[]=[linkTo('students',$r['name'],['student'=>$r['id']]),e($r['email']),$r['n'],fmt($r['created_at'].' UTC',false)];
    return $s.block('Μαθητολόγιο',table(['Μαθητής','Email','Τμήματα','Εγγραφή'],$lines).moreRows('students',25,$offset,count($list)));
}

function classesView(PDO $db,array $u,array $nav): string {
    $editable=$u['role']!=='instructor';
    $classes=classes($db,$u);
    $trainers=$editable?array_column(rows($db,"SELECT id,name FROM enak_ia_staff WHERE role='instructor' AND active=1 ORDER BY name"),'name','id'):[];
    $s='';
    if ($id=getId('class')) {
        $c=array_column($classes,null,'id')[$id]??null;
        if (!$c) throw new Denied();
        $s.=block($c['name'],'<p>'.IA_TRACKS[$c['track']].' · '.e($c['trainer']).' · '.$c['seats'].' / '.$c['capacity'].'</p>'.
            ($editable?form('assign',['class'=>$id,'previous'=>$c['trainer_id']],'fields').selectField('trainer','Εκπαιδευτής',$trainers,$c['trainer_id']).submit('Αλλαγή ανάθεσης','plain'):''),linkTo('classes','Όλα τα τμήματα'));
        if ($editable) $s.=block('Νέο μάθημα',form('lesson',['class'=>$id],'fields').input('date','Ημερομηνία και ώρα Ελλάδας','datetime-local').input('place','Τοποθεσία').submit('Προσθήκη'));
        $s.=block('Μαθήματα',agenda(lessons($db,$u,$id),$nav));
        $list=[];
        foreach(rows($db,'SELECT s.id,s.name FROM enak_ia_enrolments e JOIN enak_ia_students s ON s.id=e.student_id WHERE e.class_id=? ORDER BY s.name',[$id]) as $r)
            $list[]=['#'.$r['id'],$editable?linkTo('students',$r['name'],['student'=>$r['id']]):e($r['name'])];
        return $s.block('Μαθητές',table(['Κωδικός','Ονοματεπώνυμο'],$list)).resourceView($db,$id,$editable);
    }
    if ($editable) $s.=block('Δημιουργία τμήματος',$trainers?form('course',[],'fields').input('name','Τμήμα','text','','maxlength="90" required').
        selectField('track','Σχολή',IA_TRACKS).selectField('trainer','Εκπαιδευτής',$trainers).
        input('capacity','Θέσεις','number',20,'min="1" max="500" required').submit('Δημιουργία'):'<p>Χρειάζεται πρώτα ενεργός εκπαιδευτής από την ILUMA.</p>');
    $list=[];
    foreach ($classes as $c) $list[]=[linkTo('classes',$c['name'],['class'=>$c['id']]),IA_TRACKS[$c['track']],e($c['trainer']),$c['seats'].' / '.$c['capacity']];
    return $s.block('Τμήματα σχολής',table(['Τμήμα','Σχολή','Εκπαιδευτής','Θέσεις'],$list));
}
function attendanceView(PDO $db,array $u,array $nav,int $offset): string {
    $id=getId('lesson');
    if (!$id) {
        $list=lessons($db,$u,0,false,$offset);
        return block('Επίλεξε μάθημα',agenda($list,$nav).moreRows('attendance',25,$offset,count($list)));
    }
    $lesson=assignedLesson($db,$u,$id);
    $roster=rows($db,'SELECT s.id,s.name,m.mark,g.score FROM enak_ia_enrolments e JOIN enak_ia_students s ON s.id=e.student_id
        LEFT JOIN enak_ia_marks m ON m.lesson_id=? AND m.student_id=s.id LEFT JOIN enak_ia_grades g ON g.lesson_id=m.lesson_id AND g.student_id=s.id WHERE e.class_id=? ORDER BY s.name',[$id,$lesson['class_id']]);
    $s='<p>'.fmt($lesson['starts_at']).' · '.e($lesson['place']).'</p>';
    $future=$lesson['starts_at']>date('Y-m-d H:i:s');
    if ($future) $s.='<p>Η καταχώριση ανοίγει με την έναρξη του μαθήματος.</p>';
    if (!$roster) $s.='<p>Δεν έχουν εγγραφεί ακόμα μαθητές.</p>';
    $canEdit=!$future && $u['role']!=='office';
    if ($canEdit && $roster) $s.=form('marks',['lesson'=>$id,'revision'=>$lesson['revision']]).'<button class="plain" id="present" type="button">Όλοι παρόντες</button>';
    foreach ($roster as $student) {
        $s.='<fieldset><legend>'.e($student['name']).' · #'.$student['id'].'</legend>';
        if ($canEdit) foreach(IA_MARKS as $code=>$name)
            $s.='<label><input required type="radio" name="mark['.$student['id'].']" value="'.$code.'" '.($student['mark']===$code?'checked':'').'><span>'.$name.'</span></label>';
        if (!$canEdit) $s.='<p>'.e(IA_MARKS[$student['mark']]??'—').' · '.e($student['score']??'—').'/100</p>';
        $s.='</fieldset>';
        if ($canEdit) $s.='<div class="score">'.input('score['.$student['id'].']','Βαθμός / 100 · προαιρετικό','number',$student['score']??'','min="0" max="100" step="1"').'</div>';
    }
    if ($canEdit && $roster) $s.=submit('Αποθήκευση παρουσιών & βαθμών');
    return block($lesson['name'],$s,linkTo('attendance','Μαθήματα'));
}
function salesView(PDO $db,int $offset): string {
    $items=array_column(rows($db,"SELECT e.id,CONCAT(s.name,' · ',c.name) AS label FROM enak_ia_enrolments e JOIN enak_ia_students s ON s.id=e.student_id JOIN enak_ia_classes c ON c.id=e.class_id ORDER BY s.name"),'label','id');
    $s=block('Καταγραφή είσπραξης','<p>Καταχώρισε μόνο επιβεβαιωμένες εισπράξεις. Δεν γίνεται χρέωση κάρτας ή έκδοση απόδειξης.</p>'.
        ($items?form('receipt',[],'fields').selectField('enrolment','Εγγραφή',$items).input('amount','Ποσό σε ευρώ','text','','inputmode="decimal" required').
        input('item','Πρόσθετη αγορά ή υπηρεσία','text','','maxlength="100"').input('renew','Ανανέωση','date','','').
        input('reference','Μοναδικός αρ. παραστατικού','text','','maxlength="64" required').'<label class="tick"><input name="confirmed" required type="checkbox" value="yes">Επιβεβαιώνω την είσπραξη</label>'.submit('Καταχώριση'):'<p>Δεν υπάρχουν εγγραφές σε τμήματα.</p>'));
    $lines=[];
    foreach(rows($db,'SELECT r.*,s.name,c.name AS course,p.item FROM enak_ia_receipts r LEFT JOIN enak_ia_purchases p ON p.receipt_id=r.id JOIN enak_ia_enrolments e ON e.id=r.enrolment_id JOIN enak_ia_students s ON s.id=e.student_id JOIN enak_ia_classes c ON c.id=e.class_id ORDER BY r.id DESC LIMIT 25 OFFSET '.$offset) as $r)
        $lines[]=[fmt($r['created_at'].' UTC'),e($r['name']),e($r['course']).'<small>'.e($r['item']??'Δίδακτρα').'</small>',e($r['reference']),euros($r['cents'])];
    return $s.block('Ιστορικό εισπράξεων',table(['Ημερομηνία','Μαθητής','Τμήμα','Αναφορά','Ποσό'],$lines).moreRows('sales',25,$offset,count($lines)));
}
function teamView(PDO $db,array $u): string {
    $lines=[];
    foreach(rows($db,'SELECT id,name,email,role,active,last_login,revision FROM enak_ia_staff ORDER BY name') as $r) {
        $allowed=$r['role']!=='super' && ($u['role']==='super'||$r['role']!=='director');
        $lines[]=['<strong>'.e($r['name']).'</strong><small>'.e($r['email']).'</small>',IA_ROLES[$r['role']],fmt($r['last_login']?$r['last_login'].' UTC':null),
          badge($r['active']?'Ενεργός':'Ανενεργός',(bool)$r['active']),$allowed?form('staff',['id'=>$r['id'],'revision'=>$r['revision'],'active'=>1-$r['active']],'confirm').submit($r['active']?'Απενεργοποίηση':'Ενεργοποίηση','plain'):'—'];
    }
    return block('Λογαριασμοί προσωπικού','<p>Η ILUMA δημιουργεί λογαριασμούς με υποχρεωτικό έλεγχο δύο παραγόντων.</p>'.table(['Μέλος','Ρόλος','Τελευταία είσοδος','Κατάσταση','Πρόσβαση'],$lines));
}
function featureView(array $modules): string {
    $list=[];
    foreach(IA_MODULES as $key=>$label) {
        $on=$modules[$key];
        $list[]=[$label,badge($on?'Ενεργό':'Ανενεργό',(bool)$on),form('module',['module'=>$key,'enabled'=>1-$on],'confirm').submit($on?'Απενεργοποίηση':'Ενεργοποίηση','plain')];
    }
    return block('Διαθεσιμότητα εφαρμογών','<p>Οι αλλαγές ισχύουν για όλους τους ρόλους. Τα υπάρχοντα δεδομένα διατηρούνται.</p>'.table(['Λειτουργία','Κατάσταση','Ενέργεια'],$list));
}
function auditView(PDO $db,int $offset): string {
    $lines=[];
    foreach(rows($db,'SELECT a.*,s.name FROM enak_ia_audit a LEFT JOIN enak_ia_staff s ON s.id=a.actor_id ORDER BY a.id DESC LIMIT 25 OFFSET '.$offset) as $r)
        $lines[]=[fmt($r['created_at'].' UTC'),e($r['name']??'ILUMA CLI'),e($r['event_name']),$r['target_id']?'#'.$r['target_id']:'—'];
    return block('Ιστορικό ενεργειών',table(['Ώρα Ελλάδας','Λογαριασμός','Ενέργεια','Αναφορά'],$lines).moreRows('audit',25,$offset,count($lines)));
}
function renderAdmin(PDO $db,array $u,array $nav,string $page,array $modules,string $error): void {
    $offset=min(10000000,getId('from'));
    $panel=match($page) {
        'articles','media'=>cmsPanel($db,$page,$offset,$error),
        'home'=>dashboard($db,$u,$nav),
        'leads'=>leadsView($db,$offset),
        'students'=>studentsView($db,$u,$nav,$offset),
        'classes'=>classesView($db,$u,$nav),
        'attendance'=>attendanceView($db,$u,$nav,$offset),
        'sales'=>salesView($db,$offset),
        'security'=>securityView($db,$u),
        'inbox'=>inbox($db,$offset),
        'team'=>teamView($db,$u),
        'features'=>featureView($modules),
        'audit'=>auditView($db,$offset),
    };
    $s='<aside><a class="brand" href="/ilumadmin/">ILUM<span>ADMIN</span></a><button type="button" class="plain" id="menu" aria-expanded="false" aria-controls="sections">Μενού</button><nav id="sections">';
    foreach($nav as $key=>$name) $s.='<a href="'.url($key).'" '.($key===$page?'aria-current="page"':'').'>'.$name.'</a>';
    $s.='</nav><div class="me"><strong>'.e($u['name']).'</strong><small>'.IA_ROLES[$u['role']].'</small>'.form('logout').submit('Αποσύνδεση','plain').'</div></aside>';
    $s.='<main><header><a href="/">ΕΝΑΚ</a><span>'.e(IA_ROLES[$u['role']]).'</span>'.form('logout',[],'small-out').submit('Έξοδος','plain').'</header><div class="content">
        <div class="over">ΕΝΑΚ / '.date('d.m.Y').'</div><h1>'.e($nav[$page]).'</h1>';
    if ($error) $s.='<p role="alert">'.e($error).'</p>';
    if (!empty($_SESSION['flash'])) {$s.='<p role="status">'.e($_SESSION['flash']).'</p>';unset($_SESSION['flash']);}
    shell($nav[$page],$s.$panel.'</div></main>','app');
}
