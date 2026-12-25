<?php
[, $description,$picture,$links]=$directory[$slug];
if($slug==='site-map')$links=array_diff(array_keys($pages),['site-map']);
?>
<section class="split">
<div>
<?php if(empty($copy['summary']) && $description!==''): ?><p><?=h($description)?></p><?php endif ?>
<?php if($picture && empty($copy['photo'])): ?><img class="wide" loading="lazy" src="<?=h(media($picture))?>" alt=""><?php endif ?>
<?php if($slug==='photos'): ?>
<div class="photos">
<?php foreach(['beach','pool','aid'] as $i=>$name):
    $pic=$copy['photo'.$i]??$programs[$name][2];
    $caption=$i===2?t('Ομάδα διάσωσης','Rescue team'):$programs[$name][0]; ?>
<figure><img src="<?=h(media($pic))?>" alt="<?=h($caption)?>" loading="lazy"><figcaption><?=h($caption)?></figcaption></figure>
<?php endforeach ?></div>
<?php elseif($slug==='faq'):
foreach([
    [t('Ακτή ή πισίνα;','Beach or Pool?'),t('Για εργασία σε παραλία επίλεξε Ακτή. Για εργασία σε κολυμβητήριο ή πισίνα ξενοδοχείου δες τη σχολή Πισίνας.','For work at the beach choose Beach. For municipal and hotel pools explore the Pool course.')],
    [t('Πόσο διαρκεί η εκπαίδευση;','How long does training take?'),t('Ακτή τρεις εβδομάδες, Πισίνα τέσσερις ημέρες και Πρώτες Βοήθειες επτά ώρες σε μία ημέρα.','Beach takes three weeks, Pool four days and First Aid seven hours in one day.')],
    [t('Πώς συνδέομαι στο eClass;','How do I access eClass?'),t('Η γραμματεία εγκρίνει τον φάκελό σου μετά την εγγραφή. Αν έχεις ήδη κωδικό, χρησιμοποίησε τη σελίδα eClass.','The office approves your file after enrolment. If you already have credentials, open the eClass page.')]
] as [$question,$answer]): ?>
<details><summary><?=h($question)?></summary><p><?=h($answer)?></p></details>
<?php endforeach;endif ?>
</div>
<div>
<?php if($slug==='policies'):
foreach(['oroi-xrisis'=>t('Όροι χρήσης','Terms of use'),'gdpr-γκππδ'=>t('Προσωπικά δεδομένα','Privacy'),'pliromes'=>t('Πληρωμές','Payments'),'epistrofes'=>t('Επιστροφές','Returns'),'politiki-paradosis'=>t('Παράδοση','Delivery')] as $path=>$caption): ?>
<a class="line" href="https://enak.gr/<?=rawurlencode($path)?>/"><?=h($caption)?> ↗</a>
<?php endforeach;endif;
if($slug==='speedboat')echo '<a class="line" href="https://sxolitaxiploon.gr/">'.t('Σχολή ταχυπλόου','Speedboat school').' ↗</a>';
if($slug==='exams')echo '<a class="line" href="https://lifeguards.hcg.gr/">'.t('Λιμενικό','Port Authority').' ↗</a>';
foreach($links as $target)echo linkTo($target,$pages[$target].' →','line'); ?>
</div>
</section>
