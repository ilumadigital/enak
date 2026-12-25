<?php
need('content');
form('media'); ?>
<label>Εγκεκριμένη δημόσια εικόνα · έως 4 MB<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
<?php submit('Μεταφόρτωση');
$images=glob(STORE.'/media/*.{jpg,png,webp}',GLOB_BRACE)?:[];
$uses=[];
foreach(sql('SELECT p.slug,p.locale,v.body FROM pages p JOIN versions v ON v.slug=p.slug AND v.locale=p.locale AND v.revision=p.published') as $item){
    foreach(json_decode($item['body'],true) as $field=>$value){
        if(is_string($value) && preg_match('/^(photo[0-2]?|portrait[0-5])$/D',$field)){
            $uses[$value][]=['page'=>$item['slug'],'locale'=>$item['locale']];
        }
    }
}
if(!$images)echo '<p>Δεν υπάρχουν ακόμη τοπικές εικόνες.</p>';
echo '<div class="media-grid">';
foreach($images as $file){
    $name=basename($file);
    if($q!=='' && stripos($name,$q)===false)continue;
    echo '<article><img loading="lazy" src="'.h(media($name)).'" alt=""><h3>'.h($name).'</h3>';
    foreach($uses[$name]??[] as $target){
        echo '<a class="line" href="?tab=content&amp;'.h(http_build_query($target)).'">'.h($target['page'].' · '.$target['locale']).'</a>';
    }
    echo '</article>';
}
echo '</div>';
