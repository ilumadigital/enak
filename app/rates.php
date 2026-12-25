<?php
need('schedule');
foreach (['pool'=>'Ποσοστό έκπτωσης στα δίδακτρα πισίνας','aid'=>'Αναβάθμιση EFR σε λεπτά του ευρώ'] as $course=>$label) {
    $rate=currentRate($course);
    echo '<article><h3>'.h($programs[$course][0]).'</h3><small>Έκδοση '.$rate['revision'].'</small>';
    form('rate');
    hidden('rev',$rate['revision']);
    hidden('course',$course);
    field('value',$label,$course==='pool'?$rate['discount_percent']:$rate['upgrade_cents'],'number');
    submit('Νέα έκδοση');
    echo '</article>';
}
echo '<h3>Ιστορικό τμημάτων</h3>';
$rows=sql("SELECT * FROM class_versions ORDER BY recorded DESC,class_id DESC,revision DESC LIMIT 16 OFFSET $offset")->fetchAll();
foreach(array_slice($rows,0,15) as $change) {
    $data=json_decode($change['details'],true);
    echo '<article>#'.$change['class_id'].' · v'.$change['revision'].' · '.h($programs[$data['course']][0]).' · '.when($data['starts']).' · '.money($data['tuition']+$data['fee']).'</article>';
}
