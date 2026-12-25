<?php
$terms=classTerms($c['id']??0);
field('venue','Χώρος ή αίθουσα',$terms['venue'],'text',false);
field('instructor','Εκπαιδευτής',$terms['instructor'],'text',false);
if (!$c) {
    field('weeks','Εβδομάδες επανάληψης (1–26)',1,'number');
    field('omit','Εξαιρέσεις, π.χ. 2027-03-15, 2027-03-22','','text',false);
    echo '<small>Η προθεσμία μετακινείται ανά εβδομάδα. Το διάστημα προσφοράς είναι κοινό για τη σειρά.</small>';
}
foreach (['cutoff'=>'Κλείσιμο εγγραφών','offer_from'=>'Έναρξη προσφοράς','offer_until'=>'Λήξη προσφοράς'] as $name=>$label) {
    field($name,$label,$terms[$name]?date('Y-m-d\TH:i',$terms[$name]):'','datetime-local',false);
}
field('offer_cents','Δίδακτρα προσφοράς σε λεπτά',$terms['offer_cents']??'','number',false);
