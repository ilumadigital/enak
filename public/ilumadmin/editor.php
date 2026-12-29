<?php
declare(strict_types=1);

function cmsSave(PDO $db,string $action): array {
    if (!cmsPresent($db)) throw new InvalidInput('Χρειάζεται πρώτα εγκατάσταση του Media.');
    if ($action==='cmsEntry' && ($_POST['kind']??null)==='guide') return guideSave($db);
    $id=empty($_POST['id'])?0:number('id');
    $title=field('title',220);
    if ($action==='cmsEntry') {
        $kind=choice('kind',CMS_KINDS);
        $lang=choice('lang',['el'=>1,'en'=>1]);
        $target=choice('target',cmsTargets($kind));
        $posted=dateInput('posted');
        $live=(int)choice('live',[0=>true,1=>true]);
        $intro=$kind==='page';
        $body=field('body',$intro?800:90000);
        $cover=empty($_POST['cover'])?0:number('cover');
        if (!$posted || ($kind==='job' && $live)) throw new InvalidInput('Οι παλιές αγγελίες μένουν στο αρχείο. Έλεγξε και την ημερομηνία.');
        if ($intro && ($cover || preg_match('/[<>\r\n]|\{\{media:/',$body))) throw new InvalidInput('Η εισαγωγή δέχεται μόνο μία μικρή παράγραφο.');
        if ($intro && $live && value($db,"SELECT id FROM enak_cms_entries WHERE kind='page' AND target=? AND lang=? AND live=1 AND id<>? FOR UPDATE",[$target,$lang,$id]))
            throw new InvalidInput('Υπάρχει ενεργή εισαγωγή για αυτή τη σελίδα και γλώσσα. Επεξεργάσου την υπάρχουσα.');
        $data=[$target,$lang,$title,$posted,$body,$cover,field('excerpt',800,false),field('tags',1000,false),field('seo',500,false),$live];
        if ($id) {
            changed(run($db,'UPDATE enak_cms_entries SET target=?,lang=?,title=?,posted=?,body=?,cover=?,excerpt=?,tags=?,seo=?,live=?,revision=revision+1 WHERE id=? AND revision=? AND kind=?',
                [...$data,$id,number('revision'),$kind]));
        } else {
            if ($kind==='job') throw new Denied();
            run($db,'INSERT INTO enak_cms_entries(target,lang,title,posted,body,cover,excerpt,tags,seo,live,kind) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[...$data,$kind]);
            $id=(int)$db->lastInsertId();
        }
        cmsLinks($db,$id,$body,$cover,(bool)$live);
    } else {
        $alt=field('alt',250,false);
        $upload=$_FILES['upload']??null;
        $new=$upload && ($upload['error']??null)!==UPLOAD_ERR_NO_FILE;
        if ($id) {
            $m=one($db,'SELECT * FROM enak_cms_media WHERE id=? AND revision=? FOR UPDATE',[$id,number('revision')]);
            if (!$m) throw new InvalidInput('Το αρχείο άλλαξε. Ανανέωσε τη σελίδα.');
            $hidden=(int)choice('hidden',[0=>true,1=>true]);
            if ($hidden && ($m['site_asset'] || value($db,'SELECT 1 FROM enak_cms_links WHERE media_id=?',[$id])))
                throw new InvalidInput('Το αρχείο χρησιμοποιείται. Αφαίρεσέ το πρώτα από το περιεχόμενο.');
            run($db,'UPDATE enak_cms_media SET title=?,alt=?,hidden=?,revision=revision+1 WHERE id=?',[$title,$alt,$hidden,$id]);
        } else {
            if (!$new) throw new InvalidInput('Επίλεξε αρχείο.');
            run($db,'INSERT INTO enak_cms_media(title,alt) VALUES(?,?)',[$title,$alt]);
            $id=(int)$db->lastInsertId();
        }
        if ($new) {
            if ($upload['error']!==UPLOAD_ERR_OK || !is_string($upload['tmp_name']) || !is_uploaded_file($upload['tmp_name']))
                throw new InvalidInput('Το ανέβασμα απέτυχε. Έλεγξε το μέγεθος και τον τύπο αρχείου.');
            $values=cmsStore($upload['tmp_name'],$upload['name']);
            if (isset($m)) {
                $old=$m['mime']??(preg_match('/\.(jpe?g|png|gif|webp)$/i',$m['source_path']??'')?'image/':'application/pdf');
                if ($old!==$values[1] && !(str_starts_with($old,'image/') && str_starts_with($values[1],'image/')))
                    throw new InvalidInput('Η αντικατάσταση απαιτεί τον ίδιο τύπο αρχείου.');
            }
            run($db,'UPDATE enak_cms_media SET storage=?,mime=?,bytes=?,webp=?,ext=? WHERE id=?',[...$values,$id]);
        }
    }
    return [$id,['edit'=>$id]];
}
function cmsSearch(string $page,array $filters): string {
    $out='<form method="get" class="section">'.hidden('p',$page);
    foreach ($filters as $k=>$v) $out.=hidden($k,$v);
    return $out.input('q','Αναζήτηση με τίτλο ή ID','search',cmsQuery(),'maxlength="100"').submit('Αναζήτηση');
}
function cmsQuery(): string {
    return is_string($_GET['q']??null)?mb_substr(trim($_GET['q']),0,100):'';
}
function cmsPager(string $page,int $offset,array $filters,int $n): string {
    $filters['q']=cmsQuery();
    return '<div class="pager">'.($offset?linkTo($page,'Προηγούμενα',$filters+['from'=>max(0,$offset-24)]):'').
        ($n>24?linkTo($page,'Επόμενα',$filters+['from'=>$offset+24]):'').'</div>';
}
function cmsLibrary(PDO $db,int $offset): string {
    $id=getId('edit');
    $q=cmsQuery();
    $m=$id?one($db,'SELECT * FROM enak_cms_media WHERE id=?',[$id]):[];
    if ($m===null) throw new Denied();
    $form=str_replace('<form ','<form enctype="multipart/form-data" ',form('cmsMedia',['id'=>$id,'revision'=>$m['revision']??1]));
    if ($id && $m['storage']) $form.=cmsThumb($m).' '.linkTo('media','Λήψη πρωτοτύπου',['file'=>$id,'download'=>1]);
    $form.=input('title','Τίτλος','text',$m['title']??'','required maxlength="220"').
        input('alt','Εναλλακτικό κείμενο εικόνας','text',$m['alt']??'','maxlength="250"').
        '<label>'.($id?'Αντικατάσταση σε όλες τις χρήσεις (προαιρετικά)':'Νέο αρχείο').
        '<input type="file" name="upload" accept=".jpeg,.jpg,.png,.gif,.webp,.pdf,.mp4,.pptx,.docx,.xlsx" '.($id?'':'required').'></label>
        <p>Εικόνες, PDF, MP4, PPTX, DOCX ή XLSX έως 32 MB. Τα ασύνδετα αρχεία μένουν ιδιωτικά.</p>';
    if ($id) {
        $form.=selectField('hidden','Βιβλιοθήκη',[0=>'Διαθέσιμο',1=>'Αρχειοθετημένο'],$m['hidden']);
        $form.='<p>'.e($m['source_path']).'</p>'.($m['site_asset']?badge('Χρησιμοποιείται στο site',true):'');
        foreach (rows($db,'SELECT e.id,e.title FROM enak_cms_links l JOIN enak_cms_entries e ON e.id=l.entry_id WHERE l.media_id=?',[$id]) as $d)
            $form.='<p>'.linkTo('articles',$d['title'],['edit'=>$d['id']]).'</p>';
    }
    $out=block($id?'Media #'.$id:'Μεταφόρτωση',$form.submit('Αποθήκευση'),$id?linkTo('media','Νέο αρχείο'):'');
    $filter=is_string($_GET['filter']??null)?$_GET['filter']:'all';
    $where=match($filter){'missing'=>'storage IS NULL','used'=>'site_asset=1 OR EXISTS(SELECT 1 FROM enak_cms_links l WHERE l.media_id=m.id)',
        'hidden'=>'hidden=1','files'=>"mime NOT LIKE 'image/%'",'images'=>"mime LIKE 'image/%'",default=>'hidden=0'};
    $list=rows($db,"SELECT * FROM enak_cms_media m WHERE ($where) AND (title LIKE ? OR source_path LIKE ? OR id=?) ORDER BY id DESC LIMIT 25 OFFSET $offset",
        ["%$q%","%$q%",(int)$q]);
    $grid='<div class="section">';
    foreach (['all'=>'Όλα','images'=>'Εικόνες','files'=>'Αρχεία','used'=>'Σε χρήση','missing'=>'Εκκρεμή','hidden'=>'Αρχείο'] as $k=>$label)
        $grid.=linkTo('media',$label,['filter'=>$k]);
    $grid.='</div>'.cmsSearch('media',['filter'=>$filter]).'<div class="cms-grid">';
    foreach (array_slice($list,0,24) as $row)
        $grid.='<a href="'.url('media',['edit'=>$row['id']]).'">'.cmsThumb($row).'<small>#'.$row['id'].' · '.e($row['ext']??'Εκκρεμεί').'</small>'.e($row['title']).'</a>';
    return $out.block('Βιβλιοθήκη',$grid.'</div>'.cmsPager('media',$offset,['filter'=>$filter],count($list)));
}
function cmsThumb(array $m): string {
    return str_starts_with($m['mime']??'','image/')?'<img class="cms-thumb" loading="lazy" src="'.url('media',['file'=>$m['id']]).'" alt="'.e($m['alt']).'">':badge($m['ext']??'Εκκρεμεί');
}
function cmsPanel(PDO $db,string $page,int $offset,string $error): string {
    if (!cmsPresent($db)) return block('Προετοιμασία','<p>Εκκρεμεί η εγκατάσταση περιεχομένου από τον διαχειριστή του hosting.</p>');
    if ($page==='media') return cmsLibrary($db,$offset);
    $id=getId('edit');
    $kind=is_string($_GET['kind']??null) && isset(CMS_KINDS[$_GET['kind']])?$_GET['kind']:'article';
    if ($kind==='guide') return guidePanel($db,$error);
    if ($id || isset($_GET['new'])) {
        $d=$id?one($db,'SELECT * FROM enak_cms_entries WHERE id=?',[$id]):['kind'=>$kind,'revision'=>1];
        if (!$d || $d['kind']==='guide') throw new Denied();
        $kind=$d['kind'];
        if ($error && ($_POST['action']??'')==='cmsEntry') {
            foreach (['title','lang','target','body','posted','excerpt','tags','seo','cover','live','revision'] as $name)
                if (is_string($_POST[$name]??null)) $d[$name]=$_POST[$name];
        }
        $intro=$kind==='page';
        $s=form('cmsEntry',['id'=>$id,'revision'=>$d['revision'],'kind'=>$kind],'cms-form').
            input('title',$intro?'Εσωτερικός τίτλος':'Τίτλος','text',$d['title']??'','required maxlength="220"').
            '<div class="grid">'.selectField('target',$intro?'Σελίδα':'Κατηγορία',cmsTargets($kind),$d['target']??'').
            selectField('lang','Γλώσσα',['el'=>'Ελληνικά','en'=>'English'],$d['lang']??'el').'</div>'.
            input('posted','Ημερομηνία','date',$d['posted']??date('Y-m-d'));
        if (!$intro) {
            $s.='<div class="section"><button type="button" class="link" data-wrap="**">Έντονα</button>
                <button type="button" class="link" data-wrap="## ">Επικεφαλίδα</button>
                <button type="button" class="link" data-wrap="- ">Λίστα</button>
                <button type="button" class="link" data-wrap="link">Σύνδεσμος</button>
                <button type="button" class="link" data-preview>Προεπισκόπηση</button></div>';
        }
        $s.='<label>'.($intro?'Εισαγωγή στην υπάρχουσα διάταξη · έως 800 χαρακτήρες':'Κείμενο').
            '<textarea name="body" required rows="'.($intro?5:18).'" maxlength="'.($intro?800:90000).'">'.e($d['body']??'').'</textarea></label>';
        if (!$intro) {
            $s.='<div class="cms-preview" hidden></div><div class="grid">'.input('cover','Κεντρική φωτογραφία · ID','number',($d['cover']??0)?:'','min="1"').
                '<label>Αναζήτηση Media<input type="search" data-picker placeholder="Τίτλος ή ID"></label></div>
                <div data-results class="cms-grid"></div><p><a class="link" target="_blank" rel="noopener" href="?p=media">Άνοιγμα Media για μεταφόρτωση</a></p>'.
                input('excerpt','Περίληψη','text',$d['excerpt']??'','maxlength="800"').
                input('tags','Ετικέτες','text',$d['tags']??'','maxlength="1000"').
                input('seo','Περιγραφή SEO','text',$d['seo']??'','maxlength="500"');
        }
        $s.=selectField('live','Κατάσταση',$kind==='job'?[0=>'Ιδιωτικό αρχείο']:[0=>'Προσχέδιο',1=>'Δημοσιευμένο'],$d['live']??0).submit('Αποθήκευση');
        if (!empty($d['live'])) $s.='<p><a class="link" target="_blank" rel="noopener" href="/#/'.($d['lang']==='en'?'en/':'').($intro?e($d['target']):'post/wp-'.$id).'">Προβολή στο site</a></p>';
        return block(CMS_KINDS[$kind],$s,linkTo('articles','Πίσω στη λίστα',['kind'=>$kind]));
    }
    $s='<div class="section">';
    foreach (CMS_KINDS as $k=>$v) $s.=linkTo('articles',['guide'=>'Ενότητες και τιμές','article'=>'Άρθρα','page'=>'Εισαγωγές σελίδων','job'=>'Αρχείο αγγελιών'][$k],['kind'=>$k]);
    $q=cmsQuery();
    $list=rows($db,"SELECT id,title,lang,target,posted,live FROM enak_cms_entries WHERE kind=? AND (title LIKE ? OR tags LIKE ? OR id=?) ORDER BY posted DESC,id DESC LIMIT 25 OFFSET $offset",
        [$kind,"%$q%","%$q%",(int)$q]);
    $s.='</div>'.cmsSearch('articles',['kind'=>$kind]);
    $data=[];
    foreach (array_slice($list,0,24) as $r) $data[]=[linkTo('articles',$r['title'],['edit'=>$r['id']]),e(cmsTargets($kind)[$r['target']]),e(strtoupper($r['lang'])),fmt($r['posted'],false),badge($r['live']?'Δημόσιο':($kind==='job'?'Αρχείο':'Προσχέδιο'),(bool)$r['live'])];
    return block(CMS_KINDS[$kind],$s.table(['Τίτλος','Ενότητα','Γλώσσα','Ημερομηνία','Κατάσταση'],$data).cmsPager('articles',$offset,['kind'=>$kind],count($list)),
        $kind==='job'?'':linkTo('articles',$kind==='page'?'Νέα εισαγωγή':'Νέο άρθρο',['kind'=>$kind,'new'=>1]));
}
