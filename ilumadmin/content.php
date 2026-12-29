<?php
declare(strict_types=1);

require_once __DIR__.'/academy.php';
const CMS_KINDS=['guide'=>'Ενότητες και τιμές','article'=>'Άρθρο','page'=>'Κείμενο σελίδας','job'=>'Αγγελία αρχείου'];
const CMS_CATEGORIES=['events'=>'Νέα & εκδηλώσεις','training'=>'Εκπαίδευση','features'=>'Γενικά άρθρα','tips'=>'Συμβουλές'];
const CMS_PAGES=['academy'=>'Ακαδημία','history'=>'Ιστορικό','world'=>'Παγκόσμια ναυαγοσωστική',
    'rescue'=>'Rescue Team','coverage'=>'Ναυαγοσωστική κάλυψη','beach'=>'Ακτή','pool'=>'Πισίνα',
    'swim'=>'Κολύμβηση','aid'=>'Πρώτες βοήθειες'];
// Staff can edit a private override of each public article. Never overwrite prior work.
function cmsEditionDrafts(PDO $db): int {
    $edition=json_decode(file_get_contents(__DIR__.'/edition.json'),true,12,JSON_THROW_ON_ERROR);
    return transaction($db,function() use($db,$edition) {
        $count=0;
        foreach ($edition as $pair) {
            $saved=[];
            foreach (['el','en'] as $lang) {
                $a=$pair[$lang];
                $existing=one($db,"SELECT id FROM enak_cms_entries WHERE kind='article' AND source_url=? AND lang=? FOR UPDATE",[$a['url'],$lang]);
                if ($existing) {
                    $saved[$lang]=(int)$existing['id'];
                    continue;
                }
                if (!isset(CMS_CATEGORIES[$a['category']]) || !guideDate($a['posted'])) throw new RuntimeException('edition');
                run($db,"INSERT INTO enak_cms_entries(kind,target,lang,title,posted,body,excerpt,tags,seo,origin,source_url,live)
                    VALUES('article',?,?,?,?,?,?,?,?,'edition2027',?,0)",[$a['category'],$lang,$a['title'],$a['posted'],
                    $a['body'],$a['description'],$a['keyphrase'],$a['description'],$a['url']]);
                $saved[$lang]=(int)$db->lastInsertId();
                audit($db,null,'cms.edition',$saved[$lang]);
                $count++;
            }
            foreach (['el'=>'en','en'=>'el'] as $lang=>$other)
                run($db,"UPDATE enak_cms_entries SET peer=? WHERE id=? AND origin='edition2027' AND peer IS NULL",
                    [$saved[$other],$saved[$lang]]);
        }
        return $count;
    });
}
function cmsFolder(): string {
    $dir=privateFolder().'/media';
    checkPrivate($dir,true);
    return $dir;
}
function cmsPresent(PDO $db): bool {
    return (int)value($db,"SELECT COUNT(*) FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE()
        AND TABLE_NAME IN ('enak_cms_entries','enak_cms_media','enak_cms_links')")===3;
}
function cmsTargets(string $kind): array {
    return match($kind) {
        'guide'=>GUIDE_NAMES,'article'=>CMS_CATEGORIES,'job'=>['career'=>'Καριέρα · αρχείο'],'page'=>CMS_PAGES,default=>throw new Denied()
    };
}
function cmsRefs(string $body,int $cover): array {
    preg_match_all('/\{\{media:([1-9][0-9]{0,9})\}\}/',$body,$matches);
    return array_unique(array_filter([$cover,...array_map('intval',$matches[1])]));
}
function cmsLinks(PDO $db,int $id,string $body,int $cover,bool $publish): void {
    run($db,'DELETE FROM enak_cms_links WHERE entry_id=?',[$id]);
    foreach (cmsRefs($body,$cover) as $mid) {
        $m=one($db,'SELECT storage,mime,hidden FROM enak_cms_media WHERE id=? FOR UPDATE',[$mid]);
        $invalidCover = $mid === $cover && !str_starts_with((string)($m['mime'] ?? ''), 'image/');
        if (!$m || ($publish && (!$m['storage'] || $m['hidden'] || $invalidCover))) {
            throw new InvalidInput("Έλεγξε το αρχείο #$mid στο Media πριν από τη δημοσίευση.");
        }
        run($db,'INSERT INTO enak_cms_links(entry_id,media_id) VALUES(?,?)',[$id,$mid]);
    }
}
function cmsStore(string $file,string $name,bool $import=false): array {
    $size=filesize($file);
    $ext=strtolower(pathinfo($name,PATHINFO_EXTENSION));
    if (!$size || $size>($import && $ext==='mp4'?536870912:33554432)) throw new InvalidInput('Μη αποδεκτό μέγεθος αρχείου.');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file);
    $images=['jpg'=>'image/jpeg','jpeg'=>'image/jpeg','png'=>'image/png','gif'=>'image/gif','webp'=>'image/webp'];
    $docs=['pdf'=>'application/pdf','mp4'=>'video/mp4'];
    $office=['pptx'=>'ppt','docx'=>'word','xlsx'=>'xl'];
    $webp=null;
    if (isset($images[$ext]) && $images[$ext]===$mime) {
        $info=@getimagesize($file);
        if (!$info || $info['mime']!==$mime || $info[0]*$info[1]>64000000) throw new InvalidInput('Μη έγκυρη εικόνα.');
        if (in_array($ext,['jpg','jpeg','png'],true) && $info[0]*$info[1]<=16000000 && function_exists('imagewebp')) {
            $im=$ext==='png'?@imagecreatefrompng($file):@imagecreatefromjpeg($file);
            if ($im) {
                if ($info[0]>1920) $im=imagescale($im,1920);
                if ($im) {
                    imagealphablending($im,false);
                    imagesavealpha($im,true);
                    $tmp=tempnam(cmsFolder(),'web');
                    try {
                        if (@imagewebp($im,$tmp,84) && filesize($tmp)>0 && filesize($tmp)<$size) $webp=cmsKeep($tmp);
                    } finally { @unlink($tmp); }
                }
            }
        }
    } elseif (isset($office[$ext])) {
        $zip=new ZipArchive();
        if ($zip->open($file)!==true || $zip->locateName('[Content_Types].xml')===false
            || $zip->locateName($office[$ext].'/vbaProject.bin')!==false
            || $zip->locateName(match($ext){'docx'=>'word/document.xml','xlsx'=>'xl/workbook.xml','pptx'=>'ppt/presentation.xml'})===false)
            throw new InvalidInput('Μη έγκυρο έγγραφο.');
        $zip->close();
        $mime='application/octet-stream';
    } elseif ($import && $ext==='doc' && in_array($mime,['application/msword','application/x-ole-storage'],true)) {
        $mime='application/octet-stream';
    } elseif (!isset($docs[$ext]) || $docs[$ext]!==$mime) throw new InvalidInput('Ο τύπος ή το περιεχόμενο του αρχείου δεν υποστηρίζεται.');
    return [cmsKeep($file),$mime,$size,$webp,$ext];
}
function cmsKeep(string $file): string {
    $hash=hash_file('sha256',$file);
    $path=cmsFolder().'/'.$hash;
    if (!is_file($path)) {
        $tmp=tempnam(cmsFolder(),'new');
        try {
            if (!copy($file,$tmp) || hash_file('sha256',$tmp)!==$hash || !rename($tmp,$path)) throw new RuntimeException('storage');
        } finally { @unlink($tmp); }
    }
    checkPrivate($path);
    return $hash;
}
function cmsSend(array $m,bool $download=false): never {
    $web=!$download && $m['webp'];
    $key=$web?$m['webp']:$m['storage'];
    if (!is_string($key) || !preg_match('/^[a-f0-9]{64}$/D',$key)) throw new Denied();
    $file=cmsFolder().'/'.$key;
    checkPrivate($file);
    $type=$web?'image/webp':$m['mime'];
    $inline=!$download && str_starts_with($type,'image/');
    $name=preg_replace('~[\x00-\x1f/\\\\]+~u','-', $m['title']);
    $ext=$web?'webp':$m['ext'];
    if (!str_ends_with(strtolower($name),'.'.$ext)) $name.='.'.$ext;
    if (session_status()===PHP_SESSION_ACTIVE) session_write_close();
    while (ob_get_level()) ob_end_clean();
    header("Content-Security-Policy: default-src 'none'; sandbox");
    header('X-Content-Type-Options: nosniff');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Content-Type: '.$type);
    header('Content-Disposition: '.($inline?'inline':'attachment')."; filename*=UTF-8''".rawurlencode($name));
    header('Content-Length: '.filesize($file));
    if ($_SERVER['REQUEST_METHOD']!=='HEAD') readfile($file);
    exit;
}
