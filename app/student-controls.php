<?php
foreach(assignedClasses($p['ref']) as $current):
    $id=$current['id'];
    echo '<p>'.h($programs[$current['course']][0]).' · '.when($current['starts']).' · '.h($current['venue']).'</p>';
    if(strtotime($current['starts'])<=time()):
        echo '<p>Παρουσία · '.($current['present']===null?'Χωρίς καταχώριση':($current['present']?'Ναι':'Όχι')).'</p>';
        form('attendance');hidden('ref',$p['ref']);hidden('id',$id);hidden('rev',$current['revision']);
        hidden('previous',$current['mark_revision']); ?>
        <button class="btn" name="status" value="present">Παρουσία</button>
        <button class="btn" name="status" value="absent">Απουσία</button></form>
    <?php else:
        $choices=array_filter($destinations,fn($c)=>$c['id']!==$id && $c['course']===$current['course']
            && $c['seats']>0 && sameTerms($cart,$c));
        if(!$choices)continue;
        echo '<details><summary>Μεταφορά τμήματος</summary>';
        form('move');hidden('ref',$p['ref']);hidden('id',$id);hidden('rev',$current['revision']);
        echo '<label>Νέα ημερομηνία<select name="destination" required><option value="">Επίλεξε τμήμα</option>';
        foreach($choices as $c)echo '<option value="'.$c['id'].'-'.$c['revision'].'">'.when($c['starts']).' · '.h($c['venue']).'</option>';
        echo '</select></label><label><input required type="checkbox" name="confirm" value="yes">Μεταφορά χωρίς αλλαγή χρέωσης</label>';
        submit('Επιβεβαίωση μεταφοράς');
        echo '</details>';
    endif;
endforeach;
