<?php
function summaryPanel(array $cart,bool $paid=false){
    global $programs;
    echo '<div class="panel">';
    if($paid)echo '<h2>'.t('Αρχική αγορά','Original purchase').'</h2>';
    foreach($cart['lines'] as $line){
        echo '<h3>'.h($programs[$line['course']][0]).'</h3>'.when($line['starts']).' · '.h(($line['venue']??'')?:t('Καλλιθέα','Kallithea'));
        echo '<p>'.t('Δίδακτρα','Tuition').' '.money($line['tuition']);
        if($line['fee'])echo '<br>'.t('Εξέταση','Exam').' '.money($line['fee']);
        if($line['discount'])echo '<br>'.t('Έκπτωση','Discount').' −'.money($line['discount']);
        if($line['extra'])echo '<br>'.($cart['option']==='dual'?t('Ελληνικό + EFR','Greek + EFR'):'EFR').' +'.money($line['extra']);
        echo '</p>';
        if($line['course']==='beach')echo '<small>'.t('Εκτός συνόλου · κρατικά τέλη προς τη Λιμενική Αρχή και 380 € στη γραμματεία μόνο αν χρειαστεί σχολή ταχυπλόου.','Excluded · fees to the Port Authority and €380 at the office only if you require speedboat training.').'</small>';
    }
    echo h($cart['detail']??$cart['book']??'');
    echo '<h3>'.($paid?t('Πληρώθηκε','Paid'):t('Πληρώνεις σήμερα','Due today')).' '.money($cart['total']).'</h3><small>'.t('Υπόλοιπο ΕΝΑΚ','ENAK balance').' 0 €</small></div>';
}
?>
<section class="checkout split"><div><div class="eyebrow"><em></em><?=t('Δοκιμή · Χωρίς χρέωση','Test · No charge')?></div>
<?php if($slug==='checkout'||$slug==='offer'):
    $id=(int)($_GET['id']??0);
    $prior=$_SESSION['review']??[];
    if(!$id || ($prior["source"]["id"]??0)!==$id)$prior=[];
    $details=$prior['details']??[];
    if(isset($_GET['offer']))$cart=quotePrice((string)$_GET['offer']);
    elseif(isset($_GET['book']))$cart=bookPrice((string)$_GET['book']);
    else $cart=price([$id]); ?>
<h1>01 / <?=h($title)?></h1>
<p><?=t('Χρησιμοποίησε μόνο φανταστικά στοιχεία και email με κατάληξη .test.','Use fictional details and an email ending in .test.')?></p>
<?php form('review');
if(isset($cart['offer']))hidden('offer',$cart['offer']);
elseif(isset($cart['book']))hidden('book',$cart['book']);
else{
    hidden('id',$id);
    $base=$cart['lines'][0]['course'];
    $selected=array_column($prior['cart']['lines']??[],'id');
    foreach($programs as $c=>$pr){
        if($c===$base)continue;
        echo '<label>'.t('Προσθήκη · ','Add · ').$pr[0].'<select name="'.$c.'"><option value="">—</option>';
        foreach(catalogue($c) as $cl){
            if($cl['seats'])echo '<option value="'.$cl['id'].'" '.(in_array($cl['id'],$selected)?'selected':'').'>'.when($cl['starts']).' + '.money($cl['tuition']+$cl['fee']).'</option>';
        }
        echo '</select></label>';
    }
    $upgrade=money(currentRate('aid')['upgrade_cents']); $pct=currentRate('pool')['discount_percent'];
    if($base==='aid' && currentRate('aid')['upgrade_cents']>0): ?>
<label><?=t('Πιστοποιητικό','Certificate')?><select name="option"><option value=""><?=t('Ελληνικό','Greek')?></option>
<option value="efr" <?=($prior['cart']['option']??'')==='efr'?'selected':''?>>EFR +<?=$upgrade?></option><option value="dual" <?=($prior['cart']['option']??'')==='dual'?'selected':''?>><?=t('Ελληνικό και EFR','Greek and EFR')?> +<?=$upgrade?></option></select></label>
<?php endif;if($base==='pool' && $pct && enakSetting('ENAK_ENV')==='local'): ?>
<label><input name="discount" type="checkbox" <?=!empty($prior['cart']['lines'][0]['discount'])?'checked':''?>><?=t('Προσομοίωση εγκεκριμένης έκπτωσης '.$pct.'% στα δίδακτρα πισίνας','Simulate approved '.$pct.'% pool tuition discount')?></label>
<?php endif;
}
field('name',t('Ονοματεπώνυμο','Full name'),$details['name']??'');
field('email','Email',$details['email']??'','email');
field('invoice',t('Επωνυμία για τιμολόγιο (προαιρετικά)','Billing organisation (optional)'),$details['invoice']??'','text',false);
submit(t('Έλεγχος στοιχείων','Review details'));
echo '</div>'; summaryPanel($cart);
elseif($slug==='review'):
$r=$_SESSION['review']??null;check((bool)$r); ?>
<h1>02 / <?=h($title)?></h1><p><?=h(implode(' · ',array_filter($r['details'])))?></p>
<a class="line" href="<?=url('checkout').'?'.h(http_build_query($r['source']))?>"><?=t('Διόρθωση','Edit')?></a>
<?php if(enakSetting('ENAK_ENV')!=='local' && !sandboxEnabled()): ?>
<p><?=t('Η προεπισκόπηση σταματά εδώ. Δεν έχει γίνει κράτηση ή χρέωση.','Preview ends here. No seat was reserved and no payment was made.')?></p>
<?php else: form('reserve');hidden('key',$r['key']); ?>
<label><input type="checkbox" required name="terms" value="yes"><?=t('Αποδέχομαι τη δοκιμαστική κράτηση χωρίς πραγματική χρέωση (έκδοση 1).','I agree to a test reservation without a real charge (version 1).')?></label>
<?php $amount=money($r['cart']['total']);
submit(sandboxEnabled()?t("Πληρωμή $amount με Nexi · sandbox","Pay $amount with Nexi · sandbox"):t('Κράτηση για δοκιμή','Reserve for test').' · '.$amount);
endif;echo '</div>';summaryPanel($r['cart']);
else:
$ref=(string)($_GET['ref']??'');
check(isset($_SESSION['owned'][$ref]),'denied');
$order=row('SELECT * FROM purchases WHERE ref=?',[$ref]);
$cart=json_decode($order['snapshot'],true);
$state=$order['state'];
$labels=['expired'=>t('Η κράτηση έληξε','Reservation expired'),'pending'=>t('Ελέγχουμε την πληρωμή σου','Checking your payment'),'paid'=>t('Η πληρωμή επιβεβαιώθηκε','Payment confirmed'),'review'=>t('Χρειάζεται έλεγχος από τη γραμματεία','Office review required'),'failed'=>t('Αποτυχία πληρωμής','Payment failed'),'cancelled'=>t('Η πληρωμή ακυρώθηκε','Payment cancelled'),'refunded'=>t('Επιστροφή χρημάτων','Refunded')];
?>
<h1>03 / <?=$labels[$state]?></h1><p>ENAK · <?=h(substr($ref,0,12))?></p>
<?php if($state==='pending'):
if(enakSetting('ENAK_ENV')==='local'):
form('simulate');hidden('ref',$ref); ?>
<p><?=t('Τοπικός προσομοιωτής','Local simulator')?></p>
<?php foreach(['paid'=>t('Επιτυχία','Success'),'cancelled'=>t('Ακύρωση','Cancel'),'failed'=>t('Αποτυχία','Failure'),'timeout'=>t('Καθυστέρηση','Delay')] as $s=>$label)echo '<button class="btn" name="result" value="'.$s.'">'.$label.'</button>'; ?>
</form>
<?php else: ?>
<p><?=t('Ο έλεγχος θα συνεχιστεί και αν κλείσεις το παράθυρο. Μην ξεκινήσεις άλλη πληρωμή.','Checks will continue if you close this window. Do not start another payment.')?></p>
<a class="line" href="?ref=<?=h($ref)?>"><?=t('Ανανέωση κατάστασης','Refresh status')?></a>
<?php endif;elseif($state==='paid'):
if($cart['lines']): $student=row('SELECT dossier FROM students WHERE ref=?',[$ref]); ?>
<p><?=t('Η θέση σου έχει κλείσει. Η γραμματεία ελέγχει χωριστά τον φάκελό σου. Η επιβεβαίωση δεν είναι φορολογικό παραστατικό ή τίτλος σπουδών.','Your place is booked. The office reviews your documents separately. This confirmation is neither a tax receipt nor a qualification.')?></p>
<p><?=t('Φάκελος','File')?> · <?=$student['dossier']==='approved'?t('Εγκεκριμένος','Approved'):t('Σε αναμονή','Pending')?></p>
<?php $currentClasses=assignedClasses($ref);
echo '<h2>'.t('Τρέχον πρόγραμμα','Current schedule').'</h2>';
foreach($currentClasses as $c)echo '<p>'.h($programs[$c['course']][0]).' · '.when($c['starts']).' '.h($c['venue']).'</p>';
if($student['dossier']==='pending' && !row('SELECT id FROM documents WHERE ref=?',[$ref])): ?>
<a href="/sample.txt" class="line" download><?=t('Λήψη δοκιμαστικού εγγράφου','Download sample document')?></a>
<?php form('sample');hidden('ref',$ref); ?>
<label><?=t('Ανεβάστε μόνο το δείγμα, χωρίς προσωπικά στοιχεία.','Upload the sample only. No personal data.')?><input name="sample" type="file" accept=".txt" required></label>
<?php submit(t('Προσθήκη στον φάκελο','Add to file'));else: ?>
<p><?=t('Παραλαβή δείγματος','Sample received')?></p>
<?php endif ?>
<?=linkTo('contact',t('Οδηγίες και χάρτης','Directions and map'),'line').linkTo('e-class','eClass','line')?>
<a href="?ref=<?=h($ref)?>&amp;calendar=1" class="line"><?=t('Προσθήκη στο ημερολόγιο','Add to calendar')?></a>
<?php if(isset($_GET['calendar'])){
    ob_end_clean();header('Content-Type: text/calendar; charset=utf-8');header('Content-Disposition: attachment; filename=ENAK.ics');
    echo "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ENAK//Academy//EN\r\n";
    foreach($currentClasses as $line){
        echo "BEGIN:VEVENT\r\nUID:class-".$line['id']."@enak.gr\r\nDTSTAMP:".gmdate('Ymd\THis\Z')."\r\nDTSTART:".gmdate('Ymd\THis\Z',strtotime($line['starts']))."\r\nSUMMARY:ENAK ".$programs[$line['course']][0]."\r\nEND:VEVENT\r\n";
    }
    exit("END:VCALENDAR\r\n");
};
elseif(isset($cart['book'])):
if(isset($_GET['download'])){
    $file=privateBook($ref);
    ob_end_clean();header('Content-Type: application/pdf');header('Content-Disposition: attachment; filename=ENAK.pdf');readfile($file);exit;
}
?><a class="btn" href="?ref=<?=h($ref)?>&amp;download=1"><?=t('Ιδιωτική λήψη','Private download')?></a>
<?php endif;else:echo linkTo('contact',t('Γραμματεία','Office'),'line');endif;echo '</div>';summaryPanel($cart,$state==='paid');
endif; ?>
</section>
