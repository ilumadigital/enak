<?php
if(!isset($_SESSION['staff'])): ?>
<section class="signin"><div class="eyebrow"><em></em>ENAK / ILUMADMIN</div><h1>Σύνδεση</h1><p>Χρησιμοποίησε τον λογαριασμό της σχολής και τον εξαψήφιο κωδικό της εφαρμογής σου.</p>
<?php form('login');field('login','Όνομα χρήστη');field('password','Κωδικός','','password');field('code','Κωδικός εφαρμογής MFA');submit('Είσοδος'); ?>
</section>
<?php return;endif;
$tabs=['today'=>'Σήμερα','schedule'=>'Τμήματα','rates'=>'Τιμές','orders'=>'Παραγγελίες','students'=>'Εγγραφές','requests'=>'Αιτήματα','content'=>'Σελίδες','media'=>'Πολυμέσα','articles'=>'Άρθρα','mail'=>'Δοκιμαστική αλληλογραφία','history'=>'Ιστορικό'];
$tab=$_GET['tab']??'today';
check(isset($tabs[$tab]));
$can=fn($id)=>(in_array($id,['media','articles'],true) && allowed('content'))||($id==='rates' && allowed('schedule'))||$id==='today'||allowed($id)||($id==='schedule'&&allowed('schedule-read'));
check($can($tab),'denied');
$q=trim((string)($_GET['q']??''));$page=min(10000,max(1,(int)($_GET['p']??1)));$offset=($page-1)*15;
$match='%'.$q.'%';
?>
<section class="desk"><div class="side"><small>ILUMADMIN</small><?php foreach($tabs as $k=>$label)if($can($k))echo '<a class="'.($tab===$k?'active':'').'" href="?tab='.$k.'">'.$label.'</a>'; ?></div>
<div class="workspace"><div class="eyebrow"><em></em>ΕΝΑΚ / <?=h($_SESSION['staff'])?></div>
<h1><?=$tabs[$tab]?></h1>
<?php if($tab==='today'):echo '<div class="stats">';
foreach(['orders'=>['Προς έλεγχο',"SELECT COUNT(*) FROM purchases WHERE state='review'",'review'],'students'=>['Φάκελοι σε αναμονή',"SELECT COUNT(*) FROM students WHERE dossier='pending'",'pending'],'requests'=>['Νέα αιτήματα',"SELECT COUNT(*) FROM requests WHERE phase='new'",'new'],'schedule'=>['Επόμενα τμήματα',"SELECT COUNT(*) FROM classes WHERE active=1 AND starts>?",'']] as $id=>[$label,$query,$filter])if($can($id)): ?>
<a class="line" href="?tab=<?=$id?>&amp;q=<?=$filter?>"><strong><?=sql($query,$id==='schedule'?[date('Y-m-d H:i:s')]:[])->fetchColumn()?></strong><?=$label?> →</a>
<?php endif;
echo '</div>';
if(allowed('content'))echo '<a class="line" href="?tab=content">Επεξεργασία αρχικής →</a><a class="line" href="?tab=articles">Νέο άρθρο →</a>';
if(allowed('requests'))foreach(['business'=>'Εταιρικά','career'=>'Καριέρα','feedback'=>'Αξιολόγηση','contact'=>'Επικοινωνία','waitlist'=>'Αναμονή'] as $kind=>$label)echo '<a class="line" href="?tab=requests&amp;q='.$kind.'">'.$label.' →</a>';
endif;
if(in_array($tab,['orders','students','requests','schedule','media'],true)): ?>
<form><?php hidden('tab',$tab);field('q','Αναζήτηση με κωδικό ή κατάσταση',$q,'search',false); ?><button class="btn">Αναζήτηση</button></form>
<?php endif;
if($tab==='rates'):require ROOT.'/app/rates.php';
elseif($tab==='schedule'):
$rows=sql("SELECT * FROM classes WHERE active=1 AND starts>? AND (course LIKE ? OR CAST(id AS CHAR)=?) ORDER BY starts LIMIT 16 OFFSET $offset",[date('Y-m-d H:i:s'),$match,$q])->fetchAll();
foreach([...array_slice($rows,0,15),null] as $c):
if(!$c&&!allowed('schedule'))continue; ?>
<article><h3><?=$c?$programs[$c['course']][0].' · '.when($c['starts']):'Νέο τμήμα'?></h3>
<?php if($c)echo 'Ελεύθερες θέσεις '.available($c).' / '.$c['capacity'];
if(allowed('schedule')): ?><details><summary>Επεξεργασία</summary>
<?php form('class');hidden('id',$c['id']??0);hidden('rev',$c['revision']??0);
if($c)hidden('course',$c['course']);else echo '<label>Σχολή<select name="course"><option value="beach">Ακτή</option><option value="pool">Πισίνα</option><option value="aid">Πρώτες Βοήθειες</option></select></label>';
field('starts','Έναρξη · Ελλάδα',$c?date('Y-m-d\TH:i',strtotime($c['starts'])):'','datetime-local');
field('capacity','Θέσεις',$c['capacity']??'','number');
field('tuition','Δίδακτρα σε λεπτά του ευρώ',$c['tuition']??'','number');
field('fee','Εξέταση σε λεπτά του ευρώ',$c['fee']??0,'number');require ROOT.'/app/schedule-fields.php';submit('Αποθήκευση'); ?>
</details><?php endif ?></article>
<?php endforeach;
elseif(in_array($tab,['orders','students'])):
$students=$tab==='students';
if($students)$destinations=catalogue();
$join=$students?'JOIN students s ON s.ref=p.ref':'LEFT JOIN students s ON s.ref=p.ref';
$status=$students?'s.dossier':'p.state';
$rows=sql("SELECT p.*,s.dossier,a.txn FROM purchases p $join JOIN attempts a ON a.ref=p.ref WHERE p.ref LIKE ? OR a.txn LIKE ? OR $status=? ORDER BY p.created DESC LIMIT 16 OFFSET $offset",[$match,$match,$q])->fetchAll();
foreach(array_slice($rows,0,15) as $p):
$cart=json_decode($p['snapshot'],true); ?>
<article><strong><?=h(substr($p['ref'],0,12))?></strong> · <?=h($students?$p['dossier']:$p['state'])?>
<?php if(!$students)foreach($cart['lines'] as $l)echo '<p>'.$programs[$l['course']][0].' · '.when($l['starts']).'</p>';
if($students):
require ROOT.'/app/student-controls.php';
audit('record-read',$p['ref']);$person=json_decode(unseal($p['customer']),true);echo h($person['name'].' · '.$person['email']);
$doc=row('SELECT id FROM documents WHERE ref=?',[$p['ref']]);
if($doc){form('read-sample');hidden('id',$doc['id']);submit('Λήψη δείγματος');}
if($doc && $p['dossier']==='pending'){form('approve');hidden('ref',$p['ref']);submit('Έγκριση δοκιμαστικού φακέλου');};
else: ?>
<p><?=money($p['cents'])?> · <?=h($p['txn']??'—')?> · <?=h($cart['book']??$cart['offer']??'')?></p>
<?php if($p['state']==='paid' && isset($cart['book']) && allowed('students')){
    form('access');hidden('ref',$p['ref']);
    echo '<label><input required type="checkbox" name="confirm" value="yes">Επιβεβαίωση αλλαγής πρόσβασης</label>';
    echo '<button class="btn" name="mode" value="revoke">Ανάκληση</button><button class="btn" name="mode" value="reissue">Ανανέωση 24 ωρών</button></form>';
}
if(enakSetting('ENAK_ENV')==='local' && in_array($p['state'],['paid','review']) && in_array($_SESSION['role'],['owner','finance'])){form('refund-test');hidden('ref',$p['ref']);echo '<label><input required type="checkbox" name="confirm" value="yes">Επιβεβαίωση προσομοίωσης</label>';submit('Δοκιμαστική επιστροφή');}endif ?>
</article><?php endforeach;
elseif($tab==='requests'):
$rows=sql("SELECT * FROM requests WHERE kind LIKE ? OR phase=? OR id LIKE ? ORDER BY created DESC LIMIT 16 OFFSET $offset",[$match,$q,$match])->fetchAll();
foreach(array_slice($rows,0,15) as $r):audit('request-read',$r['id']); ?>
<article><b><?=h($r['kind'].' · '.$r['phase'])?></b><p><?=h(implode(' · ',json_decode(unseal($r['body']),true)))?></p>
<?php if($r['kind']==='waitlist'):
    $w=row('SELECT * FROM waiting_list WHERE request_id=?',[$r['id']]);
    if($w){
        $c=row('SELECT * FROM classes WHERE id=?',[$w['class_id']]);
        echo '<p>Σειρά #'.$w['ticket'].' · '.when($c['starts']).'</p>';
        if($r['phase']==='new' && pricedClass($c,classTerms($c['id']),time()) && (nextWaiting($c)['request_id']??null)===$r['id']){
            form('invite');hidden('request',$r['id']);hidden('class',$c['id']);submit('Δοκιμαστική ειδοποίηση διαθεσιμότητας');
        }
    };
elseif($r['kind']==='business'):
$offer=row('SELECT * FROM offers WHERE request_id=? AND revision=?',[$r['id'],$r['version']]);
if($offer)echo '<p>v'.$offer['revision'].' · '.money($offer['cents']).' · '.h($offer['detail']).'</p>';
if(empty($offer['accepted']) || $r['phase']==='failed'):
if($offer && !$offer['accepted'] && $offer['expires']>time())echo '<a class="line" href="/offer/?offer='.$offer['id'].'">Ιδιωτική προσφορά →</a>';
form('offer');hidden('id',$r['id']);field('detail','Αντικείμενο');field('cents','Ποσό σε λεπτά','','number');field('expires','Λήξη','','datetime-local');submit('Έκδοση προσφοράς');endif;endif; ?>
</article><?php endforeach;
elseif($tab==='media'):require ROOT.'/app/media-library.php';
elseif($tab==='articles'):
    $locale=($_GET['locale']??'el')==='en'?'en':'el';
    echo '<div class="filters"><a href="?tab=articles&amp;locale=el">Ελληνικά</a><a href="?tab=articles&amp;locale=en">Αγγλικά</a></div>';
    form('new-story');hidden('locale',$locale);field('title','Τίτλος · '.strtoupper($locale));field('slug','Διαδρομή με λατινικά πεζά, ψηφία και παύλες');submit('Δημιουργία προσχεδίου');
    $published=archivePages($locale);
    foreach(archivePages($locale,true) as $slugId=>$heading){
        echo '<a class="line" href="?tab=content&amp;locale='.$locale.'&amp;page='.h($slugId).'">'.h($heading).' · '.(isset($published[$slugId])?'Δημοσιευμένο':'Προσχέδιο').' →</a>';
    }
elseif($tab==='content'):
$id=$_GET['page']??'home';$locale=($_GET['locale']??'el')==='en'?'en':'el';
check(isset($pages[$id])||$id==='home');
$p=row('SELECT * FROM pages WHERE slug=? AND locale=?',[$id,$locale]);
$rev=$p['revision']??0;$v=pageData($id,$locale,$rev);
echo '<div class="filters page-links">';
foreach($pages as $s=>$label)echo '<a href="?tab=content&amp;locale='.$locale.'&amp;page='.($s?:'home').'">'.h($label).'</a>';
echo '</div><h3>'.h($id==='home'?'Αρχική':$pages[$id]).' · '.strtoupper($locale).'</h3>';
echo '<p>Έκδοση '.$rev.' · '.(!empty($p['published'])?'Δημοσιευμένη έκδοση '.$p['published']:'Χωρίς δημοσιευμένες αλλαγές').'</p>';
foreach(['el','en'] as $l)if(!str_starts_with($id,'stories/') || isset(archivePages($l,true)[$id]))echo '<a href="?tab=content&amp;locale='.$l.'&amp;page='.h($id).'">'.strtoupper($l).' </a>';
if($rev)echo '<a class="line" href="'.($locale==='en'?'/en':'').'/'.($id==='home'?'':$id.'/').'?preview='.$rev.'">Προεπισκόπηση →</a>';
form('content');hidden('rev',$rev);hidden('locale',$locale);hidden('page',$id);
field('title','Τίτλος',$v['title']??'','text',false); ?>
<label>Κείμενο<textarea name="summary"><?=h($v['summary']??'')?></textarea></label>
<?php
$story=str_starts_with($id,'stories/');
echo '<label>Κυρίως κείμενο · Χώρισε παραγράφους με κενή γραμμή. Για τίτλο βάλε ## και κενό.<textarea class="long" name="article" '.($story?'required':'').'>'.h($v['article']??'').'</textarea></label>';
foreach(editorFields($id) as $name=>$label){
    if(in_array($name,['answer','footer','notice'],true)){
        echo '<label>'.h($label).'<textarea name="'.$name.'">'.h($v[$name]??'').'</textarea></label>';
    }else field($name,$label,$v[$name]??'','text',false);
    if($name==='cta'){
        echo '<label>Προορισμός κουμπιού<select name="destination"><option value="">Επίλεξε σελίδα</option>';
        foreach($pages as $path=>$caption)if($path && !str_contains($path,'/'))echo '<option value="'.h($path).'" '.(($v['destination']??'')===$path?'selected':'').'>'.h($caption).'</option>';
        echo '</select></label>';
    }
}
if($id==='home'){
    $slugs=array_filter(array_keys($pages),fn($s)=>$s && !str_contains($s,'/'));
    echo '<label>Σειρά μενού · ένα αναγνωριστικό ανά γραμμή<textarea name="menu">'.h(implode("\n",$v['menu']??$slugs)).'</textarea></label>';
    echo '<small>Οι υπόλοιπες σελίδες ακολουθούν. Διαθέσιμες επιλογές · '.h(implode(', ',$slugs)).'</small>';
}
if($id==='gallery'){
    field('video','YouTube ID πρώτης ταινίας',$v['video']??'','text',false);
    field('secondVideo','YouTube ID δεύτερης ταινίας',$v['secondVideo']??'','text',false);
}
$files=glob(STORE.'/media/*.{jpg,png,webp}',GLOB_BRACE);
$assets=match($id){
    'team'=>['photo','portrait0','portrait1','portrait2','portrait3','portrait4','portrait5'],
    'photos'=>['photo','photo0','photo1','photo2'],default=>['photo']
};
foreach($assets as $key){
    echo '<label>'.($key==='photo'?'Εικόνα':($id==='photos'?'Φωτογραφία '.(intval(substr($key,-1))+1):$people[(int)substr($key,-1)][0])).'<select name="'.$key.'"><option value="">Προεπιλογή</option>';
    foreach($files as $file){$name=basename($file);echo '<option '.(($v[$key]??'')===$name?'selected':'').'>'.h($name).'</option>';}
    echo '</select></label>';
}
field('alt','Εναλλακτικό κείμενο',$v['alt']??'','text',false);
if($id==='home'){
    field('video','YouTube ID',$v['video']??'','text',false);
    field('loop','Εγκεκριμένο αρχείο MP4 στο media',$v['loop']??'','text',false);
} ?>
<button class="btn" name="mode" value="draft">Προσχέδιο</button><button class="btn" name="mode" value="publish">Δημοσίευση</button>
<?php if($rev){field('old','Αριθμός έκδοσης',$rev,'number');echo '<button name="mode" value="restore">Επαναφορά σε προσχέδιο</button>';} ?>
</form>
<?php form('media'); ?><label>Εγκεκριμένη δημόσια εικόνα<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
<?php submit('Μεταφόρτωση');
elseif($tab==='mail'):
$rows=sql("SELECT ref,kind,status,payload FROM outbox ORDER BY ref LIMIT 16 OFFSET $offset")->fetchAll();
foreach(array_slice($rows,0,15) as $m)echo '<article>'.h($m['kind'].' · '.$m['status']).'<p>'.nl2br(h(strip_tags(json_decode(unseal($m['payload']),true)['html']))).'</p></article>';
elseif($tab==='history'):
$rows=sql("SELECT * FROM history ORDER BY id DESC LIMIT 16 OFFSET $offset")->fetchAll();
foreach(array_slice($rows,0,15) as $m)echo '<article>'.h(implode(' · ',$m)).'</article>';
endif;
if(isset($rows)){
    if(!$rows)echo '<p>Δεν υπάρχουν εγγραφές.</p>';
    foreach([-1=>'Προηγούμενη',1=>'Επόμενη'] as $d=>$name)if($d===1?count($rows)>15:$page>1)echo '<a class="line" href="?'.h(http_build_query(['tab'=>$tab,'q'=>$q,'p'=>$page+$d])).'">'.$name.'</a>';
}
form('logout');submit('Έξοδος'); ?></div>
</section>
