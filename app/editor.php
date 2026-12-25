<?php
declare(strict_types=1);

function editorFields(string $id):array
{
    $fields=['meta'=>'Περιγραφή για αναζήτηση','cta'=>'Κείμενο κουμπιού','question'=>'Συχνή ερώτηση','answer'=>'Απάντηση'];
    if($id==='home')$fields+=['headline'=>'Κουμπί τμημάτων','notice'=>'Ανακοίνωση','footer'=>'Υποσέλιδο και επικοινωνία'];
    if($id==='contact')$fields+=['office'=>'Διεύθυνση','hours'=>'Ωράριο'];
    if($id==='gallery')$fields+=['firstFilm'=>'Τίτλος πρώτης ταινίας','secondFilm'=>'Τίτλος δεύτερης ταινίας'];
    if($id==='team'){
        for($i=0;$i<6;$i++)$fields+=['person'.$i=>'Όνομα '.($i+1),'role'.$i=>'Ιδιότητα '.($i+1)];
    }
    return $fields;
}

function readEditorial(string $id,array $pages):array
{
    $out=[];
    foreach(editorFields($id) as $name=>$label){
        $value=getText($name,in_array($name,['answer','footer','notice'],true)?1800:480,false);
        if($value!=='')$out[$name]=$value;
    }
    check(isset($out['question'])===isset($out['answer']));
    $destination=getText('destination',80,false);
    if(isset($out['cta'])){
        check($destination!=='' && isset($pages[$destination]) && !str_contains($destination,'/'));
        $out['destination']=$destination;
    }
    if(!str_starts_with($id,'stories/'))$out['article']=getText('article',30000,false);
    if($id==='gallery'){
        $other=getText('secondVideo',11,false);
        if($other!==''){
            check(preg_match('/^[a-zA-Z0-9_-]{11}$/D',$other)===1);
            $out['secondVideo']=$other;
        }
    }
    if($id==='home'){
        $order=preg_split('/[\s,]+/',getText('menu',3000,false),-1,PREG_SPLIT_NO_EMPTY);
        foreach($order as $slug)check(isset($pages[$slug]) && !str_contains($slug,'/'));
        $out['menu']=array_values(array_unique($order));
    }
    return $out;
}

function newStory():never
{
    need('content');
    $locale=getText('locale',2);
    $name=getText('slug',68);
    check(in_array($locale,['el','en'],true) && preg_match('/^[a-z0-9][a-z0-9-]*$/D',$name)===1);
    $id='stories/'.$name;
    $title=getText('title',240);
    tx(function()use($id,$locale,$title){
        $insert=sql('INSERT IGNORE INTO pages VALUES(?,?,1,NULL)',[$id,$locale]);
        check($insert->rowCount()===1,'changed');
        sql('INSERT INTO versions VALUES(?,?,1,?)',[$id,$locale,encode(['title'=>$title,'article'=>''])]);
        audit('article-draft',$id.'-'.$locale);
    });
    jump('/ilumadmin/?'.http_build_query(['tab'=>'content','page'=>$id,'locale'=>$locale]));
}
