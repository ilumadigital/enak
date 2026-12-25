<?php
declare(strict_types=1);
require __DIR__.'/wallet.php';

function savePortal(PDO $db,string $action): array {
    return transaction($db,function() use($db,$action) {
        $s=currentStudent($db,true);
        if (!$s) throw new Denied();
        if ($action==='forget') {
            forgetDevice($db,$s,number('id'));
            return ['p'=>'profile'];
        }
        if (!in_array($action,['reply','seen'],true)) throw new Denied();
        if ($action==='reply') run($db,'INSERT INTO enak_ia_messages(student_id,body) VALUES(?,?)',[$s['id'],field('body',2000)]);
        run($db,'UPDATE enak_ia_messages SET seen=1 WHERE student_id=? AND sender_id IS NOT NULL AND id<=?',[$s['id'],number('last')]);
        return ['p'=>'messages'];
    });
}
function glyph(string $page): string {
    $path=match($page) {
        'home'=>'M3 10 12 3l9 7v11h-7v-7h-4v7H3z',
        'classes'=>'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M7 14h2m4 0h3m-9 3h2',
        'cards'=>'M2 5h20v14H2zM2 9h20M6 15h4',
        'payments'=>'M3 5h18v15H3zM3 5l14-3v3m5 5h-7a2.5 2.5 0 0 0 0 5h7zM16 12.5h.2',
        'messages'=>'M3 4h18v13H9l-6 4zM7 9h10m-10 4h6',
        'arrow'=>'M4 12h16m-6-6 6 6-6 6',
        'profile'=>'M8 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0ZM4 21a8 8 0 1 1 16 0',
        default=>'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 7v5l3 2'
    };
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'.$path.'"/></svg>';
}
function studentLessons(PDO $db,int $id): array {
    return rows($db,'SELECT c.name,c.id,t.name AS teacher,l.starts_at,l.place,m.mark,g.score FROM enak_ia_enrolments e
        JOIN enak_ia_classes c ON c.id=e.class_id JOIN enak_ia_staff t ON t.id=c.trainer_id
        JOIN enak_ia_lessons l ON l.class_id=c.id LEFT JOIN enak_ia_marks m ON m.lesson_id=l.id AND m.student_id=e.student_id
        LEFT JOIN enak_ia_grades g ON g.lesson_id=l.id AND g.student_id=e.student_id
        WHERE e.student_id=? AND e.approved=1 ORDER BY l.starts_at',[$id]);
}
function studentAwards(PDO $db,int $id): array {
    return rows($db,'SELECT a.*,c.name FROM enak_ia_awards a JOIN enak_ia_enrolments e ON e.id=a.enrolment_id
        JOIN enak_ia_classes c ON e.class_id=c.id WHERE e.student_id=? AND e.approved=1 AND a.active=1 ORDER BY a.id DESC',[$id]);
}
function studentReceipts(PDO $db,int $id): array {
    return rows($db,'SELECT r.reference,r.created_at,r.cents,c.name,p.item,p.renew FROM enak_ia_receipts r
        JOIN enak_ia_enrolments e ON r.enrolment_id=e.id JOIN enak_ia_classes c ON c.id=e.class_id
        LEFT JOIN enak_ia_purchases p ON p.receipt_id=r.id
        WHERE e.student_id=? AND e.approved=1 ORDER BY r.created_at DESC,r.id DESC',[$id]);
}
function renewalList(array $awards,array $receipts): string {
    $data=[];
    foreach ($awards as $a) if ($a['expires']) $data[]=[$a['expires'],$a['title'],'cards'];
    foreach ($receipts as $r) if ($r['renew']) $data[]=[$r['renew'],$r['item'],'payments'];
    sort($data);
    $links='';
    foreach ($data as [$date,$name,$page]) {
        $status=$date<date('Y-m-d')?'Έληξε':($date<=date('Y-m-d',strtotime('+30 days'))?'Σύντομα':'Ανανέωση');
        $links.='<a class="detail-row" href="?p='.$page.'"><span>'.e($name).'<small>'.$status.' · '.fmt($date,false).'</small></span>'.glyph('arrow').'</a>';
    }
    return $links?block('Ανανεώσεις',$links):'';
}
function portalHome(PDO $db,array $u,array $lessons,array $features,int $unread): string {
    $next=null;
    $attended=0;
    $count=0;
    foreach ($lessons as $l) {
        if (!$next && $l['starts_at']>=date('Y-m-d H:i:s')) $next=$l;
        if ($l['mark']) $count++;
        if (in_array($l['mark'],['present','late'],true)) $attended++;
    }
    $mob='<a class="next" href="?p=classes"><div class="over">Επόμενο μάθημα</div>';
    $mob.=$next?'<h2>'.e($next['name']).'</h2><strong>'.glyph('classes').fmt($next['starts_at']).'</strong><span>'.e($next['place']).'</span><small>Εκπαιδευτής · '.e($next['teacher']).'</small>':
        '<h2>Τα τμήματά μου</h2><span>Δεν έχει προγραμματιστεί επόμενο μάθημα.</span>';
    $mob.='<b>Δες το πρόγραμμα '.glyph('arrow').'</b></a>';
    $awards=studentAwards($db,$u['id']);
    $mob.='<div class="shortcuts">'.(!empty($features['attendance'])?'<a href="?p=classes"><strong>'.$attended.' / '.$count.'</strong>Παρουσίες</a>':'').
        '<a href="?p=cards"><strong>'.count($awards).'</strong>Κάρτες</a><a href="?p=messages"><strong>'.$unread.'</strong>Νέα μηνύματα</a></div>';
    $latest=rows($db,'SELECT r.*,c.name FROM enak_ia_resources r JOIN enak_ia_classes c ON c.id=r.class_id
        JOIN enak_ia_enrolments e ON e.class_id=r.class_id WHERE e.student_id=? AND e.approved=1 AND r.active=1 ORDER BY r.id DESC LIMIT 4',[$u['id']]);
    $news='';
    foreach ($latest as $r) $news.='<details><summary>'.e($r['title']).'<small>'.e($r['name']).' · '.fmt($r['created_at'].' UTC',false).'</small></summary><p>'.nl2br(e($r['body'])).'</p></details>';
    $renew=renewalList($awards,$features['sales']?studentReceipts($db,$u['id']):[]);
    return $mob.'<div class="portal-grid"><div>'.block('Νέα από τη σχολή',$news?:'<p>Εδώ θα βρεις τις ανακοινώσεις των τμημάτων σου.</p>').'</div><div>'.$renew.
        block('Γραμματεία','<a class="detail-row" href="?p=messages">Στείλε μήνυμα'.glyph('arrow').'</a><a class="detail-row" href="tel:+302109575470">210 957 5470'.glyph('arrow').'</a>').'</div></div>';
}
function portalCourses(PDO $db,int $student,array $lessons,bool $attendance): string {
    $sections='';
    $courses=rows($db,'SELECT c.id,c.name,c.track,s.name AS teacher FROM enak_ia_classes c JOIN enak_ia_enrolments e ON e.class_id=c.id
         JOIN enak_ia_staff s ON s.id=c.trainer_id WHERE e.student_id=? AND e.approved=1 ORDER BY e.id DESC',[$student]);
    foreach ($courses as $c) {
        $next=$history=[];
        foreach ($lessons as $l) {
            if ($l['id']!==$c['id']) continue;
            $when='<strong>'.fmt($l['starts_at']).'</strong><small>'.e($l['place']).'</small>';
            if ($l['starts_at']>=date('Y-m-d H:i:s')) $next[]=[$when];
            else $history[]=$attendance?[$when,e(IA_MARKS[$l['mark']]??'—'),$l['score']===null?'—':$l['score'].' / 100']:[$when];
        }
        $sections.=block($c['name'],'<p>'.IA_TRACKS[$c['track']].' · '.e($c['teacher']).'</p>'.table(['Πρόγραμμα'],$next,'Δεν υπάρχουν επόμενα μαθήματα.').
            ($history?table($attendance?['Μάθημα','Παρουσία','Βαθμός']:['Μάθημα'],array_reverse($history)):'')).resourceView($db,$c['id'],false);
    }
    return $sections;
}
function portalCards(PDO $db,array $u): string {
    $cards='';
    $wallet=settings()['wallet']??[];
    $photo=value($db,'SELECT photo FROM enak_ia_portal WHERE id=?',[$u['id']]);
    foreach (studentAwards($db,$u['id']) as $a) {
        $expired=$a['expires'] && $a['expires']<date('Y-m-d');
        $cards.='<article><div class="license"><div class="license-top"><b>ΕΝΑΚ</b><span>'.($expired?'Έληξε':'Σε ισχύ').'</span></div>'.
            '<div class="holder">'.portrait($photo,$u['name']).'<div><h2>'.e($a['title']).'</h2><strong>'.e($u['name']).'</strong></div></div>'.
            '<div class="license-data"><span><small>Αριθμός</small>'.e($a['serial']).'</span><span><small>Έκδοση</small>'.fmt($a['issued'],false).'</span>'.
            '<span><small>Λήξη</small>'.fmt($a['expires'],false).'</span></div></div><p>'.e($a['issuer']).' · '.e($a['name']).'</p>';
        if (!$expired) foreach (['apple'=>'Apple Wallet','google'=>'Google Wallet'] as $key=>$name) {
            if (($wallet[$key]['enabled']??false)===true) $cards.=form('wallet',['id'=>$a['id'],'provider'=>$key]).submit('Προσθήκη στο '.$name,'plain');
        }
        $cards.='</article>';
    }
    return $cards?'<div class="portal-grid">'.$cards.'</div><p>Προσωπική προβολή των στοιχείων που κατέγραψε η σχολή. Για επίσημη χρήση χρειάζεσαι το πρωτότυπο έγγραφο. Η κάρτα Wallet εμφανίζει μόνο τίτλο και διάρκεια ισχύος.</p>':
        block('Άδειες & διακρίσεις','<p>Οι κάρτες σου θα εμφανιστούν εδώ μόλις τις καταχωρίσει η γραμματεία.</p>');
}
function portalPayments(PDO $db,int $id): string {
    $list=[];
    $sum=0;
    foreach (studentReceipts($db,$id) as $p) {
        $sum+=$p['cents'];
        $list[]=['<strong>'.e($p['item']??'Δίδακτρα').'</strong><small>'.e($p['name']).'</small>',fmt($p['created_at'].' UTC',false),
            e($p['reference']),fmt($p['renew'],false),euros($p['cents'])];
    }
    return block('Πληρωμές & πρόσθετες αγορές',table(['Περιγραφή','Ημερομηνία','Αναφορά','Ανανέωση','Ποσό'],$list),badge(euros($sum),true));
}
function renderPortal(PDO $db,array $s,string $error): void {
    $page=$_GET['p']??'home';
    $features=modules($db);
    $nav=['home'=>'Αρχική','classes'=>'Μαθήματα','cards'=>'Κάρτες'];
    if ($features['sales']) $nav['payments']='Πληρωμές';
    $nav['messages']='Μηνύματα';
    $titles=$nav+['profile'=>'Ο λογαριασμός μου'];
    if (!is_string($page) || !isset($titles[$page])) throw new Denied();
    $unread=(int)value($db,'SELECT COUNT(*) FROM enak_ia_messages WHERE student_id=? AND sender_id IS NOT NULL AND seen=0',[$s['id']]);
    $body=match ($page) {
        'home'=>portalHome($db,$s,studentLessons($db,$s['id']),$features,$unread),
        'classes'=>portalCourses($db,$s['id'],studentLessons($db,$s['id']),(bool)$features['attendance']),
        'cards'=>portalCards($db,$s),
        'payments'=>portalPayments($db,$s['id']),
        'messages'=>block('Γραμματεία',conversation($db,$s['id'])),
        'profile'=>block($s['name'],'<p>'.e($s['email']).'</p>'.form('logout').submit('Αποσύνδεση','plain')).securityView($db,$s)
    };
    $head='<div class="portal-top"><a class="brand" href="/myenak/">'.brand().'</a><a href="?p=profile" class="user-link" aria-label="Ο λογαριασμός μου">'.glyph('profile').'</a></div>';
    $menu='<nav class="tabs" aria-label="MyENAK">';
    foreach ($nav as $id=>$name) $menu.='<a href="?p='.$id.'" '.($id===$page?'aria-current="page"':'').'>'.glyph($id).$name.($id==='messages' && $unread?'<b>'.$unread.'</b>':'').'</a>';
    $menu.='</nav>';
    $title=$page==='home'?$s['name']:$titles[$page];
    $msg=$error?'<p role="alert">'.e($error).'</p>':'';
    if (isset($_SESSION['flash'])) {$msg.='<p role="status">'.e($_SESSION['flash']).'</p>';unset($_SESSION['flash']);}
    shell($titles[$page],$head.$menu.'<main><div class="over">ΕΝΑΚ / '.date('d.m.Y').'</div><h1>'.e($title).'</h1>'.$msg.$body.'</main>','portal');
}
