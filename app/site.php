<?php
$classes=isCatalogueOnly()?[]:catalogue();
$next=[];
foreach($classes as $c)if($c['seats'])$next[$c['course']]??=$c;
$course=array_search($slug,array_column($programs,3),true);
$key=$course!==false?array_keys($programs)[$course]:null;
$city=t('Καλλιθέα','Kallithea');
$note=t('Δοκιμή · Οι ώρες, οι θέσεις και οι τιμές είναι ενδεικτικές.','Preview · Times, places and fees are for testing.');
$poster=($copy['photo']??'')?:($programs[$key][2]??'a-89.jpg');
$film=($copy['video']??'')?:'hVqfCD4jgxM';
if($slug===''): ?>
<div class="hero"><img class="poster" fetchpriority="high" src="<?=media($poster)?>" alt="<?=h($copy['alt']??'')?>">
<?php if(!empty($copy['loop'])): ?><video muted playsinline loop preload="none" aria-hidden="true" data-loop="<?=media($copy['loop'])?>"></video><button class="pause" hidden><?=t('Παύση','Pause')?></button><?php endif ?>
<div class="heroText"><div class="eyebrow"><em></em><?=h($title)?></div>
<h1><?=h(($copy['summary']??'')?:t('Γίνε ναυαγοσώστης.','Become a lifeguard.'))?></h1>
<div class="actions"><a class="btn" href="#dates"><?=h(($copy['headline']??'')?:t('Δες τα τμήματα','View dates'))?> <span>↓</span></a>
<a class="film" data-film="<?=h($film)?>" href="https://www.youtube.com/watch?v=<?=h($film)?>"><i aria-hidden="true"></i><?=t('Δες την ταινία','Watch film')?></a></div>
</div><small class="edge">ENAK &nbsp; / &nbsp; <?=t('ΑΠΟ ΤΟ','EST.')?> 1996</small></div>
<?php elseif($key): $n=$next[$key]??null; ?>
<section class="school"><div><div class="eyebrow"><em></em><?=h($programs[$key][1])?> · <?=$city?></div><h1><?=h($title)?></h1>
<p><?=h(($copy['summary']??'')?:$programs[$key][4])?></p></div>
<img class="schoolpic" src="<?=media($poster)?>" alt="<?=h($copy['alt']??'')?>">
<?php if($n): ?><aside><b><?=when($n['starts'])?></b><strong><?=money($n['tuition']+$n['fee'])?></strong><a class="btn" href="#dates"><?=t('Δες τα τμήματα','View classes')?> ↓</a></aside><?php endif ?>
</section>
<?php else: ?>
<section class="opening"><div class="eyebrow"><em></em>ENAK / 1996</div><h1><?=h($title)?></h1>
<?php if(!empty($copy['photo'])): ?><img class="wide" src="<?=media($poster)?>" alt="<?=h($copy['alt']??'')?>"><?php endif ?>
<?php if(!empty($copy['summary'])): ?><p><?=nl2br(h($copy['summary']))?></p><?php endif ?></section>
<?php endif ?>
<?php require ROOT.'/app/sections.php';
if(isset($directory[$slug]))require ROOT.'/app/directory-page.php';
if($slug==='stories' && $archive): ?><section><?php foreach($archive as $s=>$heading)echo linkTo($s,$heading,'line'); ?></section>
<?php endif ?>
<?php if(in_array($slug,['','courses'],true)): ?>
<section class="finder"><div><div class="eyebrow"><em></em><?=t('Εκπαίδευση','Training')?></div>
<h2><?=t('Τι θέλεις να μάθεις;','What will you learn?')?></h2>
<?php $i=0;foreach($programs as $id=>$p): $n=$next[$id]??null; ?>
<a class="choice" href="<?=url($p[3])?>" data-frame="<?=media($p[2])?>"><small>0<?=++$i?></small><div><?=h($p[0])?><small><?=h($p[1])?><?= $n?' · '.date('d.m.Y',strtotime($n['starts'])).' · '.money($n['tuition']+$n['fee']):'' ?></small></div>→</a>
<?php endforeach ?><small><?=$note?></small>
</div><img loading="lazy" src="<?=media('a-89.jpg')?>" alt=""></section>
<?php endif ?>
<?php if($key || in_array($slug,['','schedule','courses'],true)):
$filter=$key??($_GET['course']??''); ?>
<section id="dates"><div class="eyebrow"><em></em><?=$city?> · Europe/Athens</div><h2><?=t('Επόμενα τμήματα','Upcoming classes')?></h2>
<p><?=$note?></p>
<?php if(!$key): ?><div class="filters"><?php foreach([''=>[t('Όλα','All')]]+$programs as $id=>$p): ?>
<a class="<?=$id===$filter?'active':''?>" href="?course=<?=$id?>#dates"><?=$p[0]?></a><?php endforeach ?></div><?php endif ?>
<?php $count=0;foreach($classes as $c):if($filter && $filter!==$c['course'])continue;
$p=$programs[$c['course']];$seats=$c['seats'];$count++; ?>
<div class="date"><b><?=linkTo($p[3],$p[0])?></b><div><?=when($c['starts'])?><small><?=h($c['venue']?:$city)?> · <?=$seats?> <?=t('θέσεις','places')?></small>
<?php if($c['instructor']): ?><small><?=h($c['instructor'])?></small><?php endif ?>
<?php if($c['cutoff']): ?><small><?=t('Έως ','Until ').date('d.m H:i',$c['cutoff'])?></small><?php endif ?></div>
<strong><?=money($c['tuition']+$c['fee'])?><?php if(isset($c['offer_until'])): ?><small><?=t('Προσφορά έως ','Offer until ').date('d.m H:i',$c['offer_until'])?></small><?php endif ?></strong>
<?php if(isIluma()):echo linkTo('contact',t('Γραμματεία','Contact us'),'btn');else: ?><a class="btn" href="<?=url($seats?'checkout':'contact')?>?id=<?=$c['id']?>"><?=$seats?t('Κλείσε θέση','Book a place'):t('Αναμονή','Join waitlist')?> →</a><?php endif ?></div>
<?php endforeach;if(!$count): ?>
<p><?=t('Για τις επόμενες ημερομηνίες και τα δίδακτρα, επικοινώνησε με τη γραμματεία.','Contact the academy for upcoming dates and tuition fees.')?></p>
<?=linkTo('contact',t('Επικοινωνία','Contact us'),'btn')?>
<?php endif ?>
<details><summary><?=t('Ακτή ή πισίνα;','Beach or pool?')?></summary><p><?=t('Για εργασία στη θάλασσα ξεκίνα με την Ακτή. Για εκπαίδευση αποκλειστικά σε πισίνα δες το τετραήμερο πρόγραμμα.','Choose Beach to train for open water. For pool work, explore the four-day Pool course.')?></p></details>
</section>
<?php endif ?>
<?php if($key): ?>
<?php if($key==='aid'): ?><section id="workplace-first-aid"><?=linkTo('business',t('Πρώτες Βοήθειες για την ομάδα σου','First Aid for your team'),'line')?></section><?php endif ?>
<section class="split"><div><h2><?=t('Πρακτική και εξετάσεις','Training and exams')?></h2><p><?=h($programs[$key][5])?></p><p><?=h($programs[$key][6])?></p></div>
<div><h3><?=t('Πριν ξεκινήσεις','Before you start')?></h3><p><?=t('Επιβεβαίωσε τα απαιτούμενα δικαιολογητικά με τη γραμματεία πριν από το πρώτο μάθημα.','Confirm the documents you need with the office before the first lesson.')?></p>
<?php if($key!=='aid')echo linkTo($key.'-documents',t('Δικαιολογητικά','Documents'),'line'); ?>
<?=linkTo('team',t('Γνώρισε την ομάδα','Meet the team'),'line')?><?=linkTo('contact',t('Γραμματεία','Office'),'line')?>
<?php if($key==='beach'): ?><a class="line" href="https://lifeguards.hcg.gr/"><?=t('Λιμενικό','Port Authority')?> →</a><?php endif ?>
<?=linkTo('gallery',t('Ταινίες της σχολής','Academy films'),'line')?></div></section>
<?php endif ?>
<?php if($slug==='')require ROOT.'/app/tube.php'; ?>
<?php if(in_array($slug,['','rescue','stories'],true)): ?>
<section class="feature"><img loading="lazy" src="<?=media('a-63.jpg')?>" alt="<?=t('Πλήρωμα της ΕΝΑΚ σε σκάφος διάσωσης','ENAK rescue crew on board')?>"><div>
<div class="eyebrow"><em></em>ENAK RESCUE TEAM</div><h2><?=t('Στη θάλασσα της Μυτιλήνης','Off the coast of Mytilene')?></h2><p><?=t('Από τον Νοέμβριο του 2015 μέχρι τον Φεβρουάριο του 2016, εθελοντές της ομάδας συμμετείχαν στη διάσωση προσφύγων στη Μυτιλήνη. Στην ομάδα συναντιούνται απόφοιτοι της σχολής και εθελοντές ναυαγοσώστες.','From November 2015 to February 2016, volunteers took part in refugee rescue efforts off Mytilene. The team brings together academy graduates and volunteer lifeguards.')?></p>
<?=linkTo('team',t('Η ομάδα','Our team'),'line').linkTo('business',t('Χρειάζομαι ναυαγοσωστική κάλυψη','I need lifeguard cover'),'line')?></div></section>
<?php endif ?>
<?php if($slug==='courses'): ?><section><h2><?=t('Περισσότερα προγράμματα','More programmes')?></h2>
<a class="line" href="https://sxolitaxiploon.gr/"><?=t('Ταχύπλοο · πληρωμή στη γραμματεία','Speedboat · pay at the office')?> →</a>
<?=linkTo('contact',t('Κολύμβηση και Care for Children','Swimming and Care for Children'),'line').linkTo('business',t('Εταιρική εκπαίδευση','Corporate training'),'line')?></section><?php endif ?>
<?php if($slug==='team'): ?><section class="people">
<?php foreach($people as $i=>[$el,$en,$r,$e,$pic]):$pic=$copy['portrait'.$i]??$pic; ?>
<article><?php if($pic): ?><img src="<?=media($pic)?>" alt=""><?php endif ?><h3><?=h(($copy['person'.$i]??'')?:t($el,$en))?></h3><?=h(($copy['role'.$i]??'')?:t($r,$e))?></article>
<?php endforeach ?></section><?php endif ?>
<?php if(in_array($slug,['gallery','stories',''],true)):
$first=$slug==='gallery'?$film:'hVqfCD4jgxM';
$second=($copy['secondVideo']??'')?:'zLHk1GcO2io'; ?><section><h2>Lifeguard Stories</h2>
<p><?=t('Η Κατερίνα Τσιομίδου μιλά για την επιλογή του επαγγέλματος και τη στιγμή της διάσωσης.','Katerina Tsiomidou talks about choosing her profession and the experience of a rescue.')?></p>
<a class="line" data-film="<?=h($first)?>" href="https://www.youtube.com/watch?v=<?=h($first)?>">01 / <?=h(($copy['firstFilm']??'')?:t('Κατερίνα Τσιομίδου','Katerina Tsiomidou'))?> →</a>
<?php if($slug==='gallery'): ?><a class="line" data-film="<?=h($second)?>" href="https://www.youtube.com/watch?v=<?=h($second)?>">02 / <?=h(($copy['secondFilm']??'')?:t('Επίδειξη ναυαγοσωστικής','Lifeguarding demonstration'))?> →</a><?php endif ?></section><?php endif ?>
<?php if($slug==='e-class'): ?><section><h2><?=t('Τα μαθήματά σου','Your lessons')?></h2>
<p><?=t('Η γραμματεία εγκρίνει την πρόσβαση μετά την εγγραφή. Κάθε μάθημα κλείνει με τεστ δέκα ερωτήσεων. Οι υπάρχοντες μαθητές συνεχίζουν στην τρέχουσα πλατφόρμα.','The office approves access after enrolment. Each lesson ends with a ten-question test. Current students continue on the existing platform.')?></p>
<p><?=t('Ακτή 21 ημέρες · Πισίνα 4 · Ταχύπλοο 10 · Πρώτες Βοήθειες ή EFR 1','Beach 21 days · Pool 4 · Speedboat 10 · First Aid or EFR 1')?></p>
<?php foreach(array_keys($_SESSION['owned']??[]) as $mine){
    foreach(sql("SELECT asset,expires FROM grants_private WHERE ref=? AND revoked=0 AND expires>? AND asset LIKE 'course-%'",[$mine,time()]) as $access){
        $courseName=$programs[substr($access['asset'],7)][0]??'';
        echo '<p>'.h($courseName).' · '.t('Τοπική έγκριση έως ','Local approval until ').date('d.m.Y H:i',$access['expires']).'</p>';
    }
} ?>
<a class="btn" href="https://enak.gr/e-class/"><?=t('Είσοδος στο eClass','Open eClass')?> →</a></section><?php endif ?>
<?php if($slug==='enak-books'): ?><section><h2><?=t('Συλλογή ασφάλειας','Safety Essentials Collection')?></h2>
<p>SET01 · <?=t('Τρεις τίτλοι σε μία ψηφιακή έκδοση','Three titles in a single digital edition')?></p>
<?php if(!isIluma())foreach(sql('SELECT * FROM books WHERE active=1') as $b)if(is_file(STORE.'/books/'.$b['asset'])): ?><a class="line" href="<?=url('checkout')?>?book=<?=h($b['sku'])?>"><?=h($b['title']).' · '.money($b['cents'])?></a><?php endif ?>
<a class="line" href="https://enak.gr/enak-books/"><?=t('Κατάλογος εκδότη','Publisher catalogue')?> →</a></section><?php endif ?>
<?php if(in_array($slug,['career','business','contact','feedback'],true)): ?><section class="split"><div>
<?php if($slug==='contact'): ?><h2><?=t('Γραμματεία','Office')?></h2><p><?=h(($copy['office']??'')?:t('Μαντζαγριωτάκη 72, Καλλιθέα 17672','72 Mantzagriotaki St, Kallithea 17672'))?><br><?=h(($copy['hours']??'')?:t('Δευτέρα – Παρασκευή · 10:00–18:00','Monday – Friday · 10:00–18:00'))?></p>
<a class="line" href="https://www.google.com/maps/search/?api=1&amp;query=ENAK+Kallithea"><?=t('Χάρτης','Map')?> →</a>
<?php elseif($slug==='business'): ?><p><?=t('Για δήμους, ξενοδοχεία και επιχειρήσεις. Ζήτησε προσφορά για κάλυψη ακτής, πισίνας ή εκπαίδευση προσωπικού.','For municipalities, hotels and businesses. Request a quote for beach or pool cover, or staff training.')?></p>
<?php elseif($slug==='career'): ?><p><?=t('Δήλωσε ενδιαφέρον για θέση στην ακτή, στην πισίνα ή στην εκπαίδευση.','Register interest in beach, pool or teaching work.')?></p><?php endif ?>
<?php if(isIluma()): ?>
</div><div class="panel"><div class="eyebrow"><em></em>ENAK</div>
<h2><?=t('Μίλησε μαζί μας','Get in touch')?></h2>
<a class="line" href="tel:+302109575470">210 9575 470 →</a>
<a class="line" href="mailto:info@enak.gr">info@enak.gr →</a>
<?php else: ?>
<p><?=t('Μόνο δοκιμή με συνθετικά στοιχεία. Δεν αποστέλλεται email.','Use fictional details only. No emails will be sent.')?></p></div><div>
<?php if(isset($_GET['saved']))echo '<h3>'.t('Το αίτημα αποθηκεύτηκε.','Request saved.').'</h3>';
if(isset($_GET['queued']))echo '<h3>'.t('Το αίτημα αναμονής καταχωρίστηκε. Δεν έχει γίνει κράτηση.','Waitlist request recorded. No seat has been reserved.').'</h3>';
$waiting=$slug==='contact' && isset($_GET['id']);
if($waiting){
    $class=waitingClass((int)$_GET['id']);
    check(!available($class),'changed');
    echo '<h2>'.t('Λίστα αναμονής','Waitlist').'</h2><p>'.h($programs[$class['course']][0]).' · '.when($class['starts']).'</p>';
}
form('request');hidden('kind',$waiting?'waitlist':$slug);
if($waiting)hidden('class',$class['id']);
field('email','Email · student@example.test','','email');
if($slug==='business'){field('place',t('Τόπος','Location'));field('dates',t('Ημερομηνίες','Dates'));}
?><label><?=t('Περιγραφή','Details')?><textarea required name="message" maxlength="800"></textarea></label>
<?php submit(t('Αποθήκευση','Save'));endif; ?></div></section><?php endif ?>
<?php if($slug==='search'): ?><section><form><label><?=t('Τίτλος σελίδας','Page title')?><input name="q" value="<?=h($_GET['q']??'')?>"></label><button class="btn"><?=t('Αναζήτηση','Search')?></button></form>
<?php foreach($pages as $id=>$label)if(preg_match('/'.preg_quote((string)($_GET['q']??''),'/').'/iu',$label))echo linkTo($id,$label,'line'); ?></section><?php endif ?>
<?php if($slug==='404')echo '<section>'.linkTo('',t('Αρχική','Home'),'btn').'</section>'; ?>
