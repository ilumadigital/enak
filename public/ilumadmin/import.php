<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') { http_response_code(404); exit; }
umask(0077);
ini_set('display_errors','0');
ini_set('zend.exception_ignore_args','1');
require __DIR__.'/core.php';
require __DIR__.'/content.php';

function cmsSetup(PDO $db): void {
    $dir=privateFolder().'/media';
    if (!file_exists($dir)) mkdir($dir,0700);
    cmsFolder();
    $tail=' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $db->exec("CREATE TABLE IF NOT EXISTS enak_cms_media (
        id INT AUTO_INCREMENT PRIMARY KEY, source_path TEXT, variant_path TEXT, site_asset TINYINT NOT NULL DEFAULT 0,
        title VARCHAR(220) NOT NULL, alt VARCHAR(250) NOT NULL, storage CHAR(64), webp CHAR(64), mime VARCHAR(100),
        ext VARCHAR(10), bytes BIGINT, hidden TINYINT NOT NULL DEFAULT 0, revision INT NOT NULL DEFAULT 1,
        INDEX(storage)) AUTO_INCREMENT=100000".$tail);
    $db->exec("CREATE TABLE IF NOT EXISTS enak_cms_entries (
        id INT AUTO_INCREMENT PRIMARY KEY, kind VARCHAR(16) NOT NULL, target VARCHAR(48) NOT NULL, lang VARCHAR(2) NOT NULL,
        title VARCHAR(240) NOT NULL, posted DATE NOT NULL, body MEDIUMTEXT NOT NULL, cover INT NOT NULL DEFAULT 0,
        excerpt TEXT NOT NULL, tags TEXT NOT NULL, seo TEXT NOT NULL, live TINYINT NOT NULL DEFAULT 0,
        origin VARCHAR(24) NOT NULL DEFAULT 'admin', source_url TEXT, peer INT NULL, revision INT NOT NULL DEFAULT 1,
        INDEX(live,lang,posted)) AUTO_INCREMENT=100000".$tail);
    $db->exec("CREATE TABLE IF NOT EXISTS enak_cms_links (
        entry_id INT NOT NULL, media_id INT NOT NULL, PRIMARY KEY(entry_id,media_id),
        FOREIGN KEY(entry_id) REFERENCES enak_cms_entries(id), FOREIGN KEY(media_id) REFERENCES enak_cms_media(id))".$tail);
}
function cmsSeed(PDO $db): void {
    $path=privateFolder().'/content.json';
    checkPrivate($path);
    $data=json_decode(file_get_contents($path),true,20,JSON_THROW_ON_ERROR);
    if ($data['version']!==1 || !$data['entries'] || !$data['media']) throw new RuntimeException('format');
    transaction($db,function() use($data,$db) {
        foreach ($data['media'] as $m) {
            if ($m['id']<1 || $m['id']>=100000) throw new RuntimeException('id');
            if (value($db,'SELECT 1 FROM enak_cms_media WHERE id=?',[$m['id']])) continue;
            run($db,'INSERT INTO enak_cms_media(id,source_path,variant_path,site_asset,title,alt) VALUES(?,?,?,?,?,?)',
                [$m['id'],$m['path'],$m['alias']??null,(int)$m['site'],$m['title'],$m['alt']]);
        }
        foreach ($data['entries'] as $d) {
            if ($d['protected'] || ($d['kind']==='page' && ($d['original']!=='intro' || mb_strlen($d['body'])>240))) continue;
            if ($d['id']<1 || $d['id']>=100000 || !isset(cmsTargets($d['kind'])[$d['target']])
                || !in_array($d['lang'],['el','en'],true)) throw new RuntimeException('format');
            if (value($db,'SELECT 1 FROM enak_cms_entries WHERE id=?',[$d['id']])) continue;
            $origin=$d['original']==='lesson'?'lesson':($d['status']==='publish'?'wordpress':'draft');
            run($db,'INSERT INTO enak_cms_entries(id,kind,target,lang,title,posted,body,cover,excerpt,tags,seo,origin,source_url,peer)
                VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',[$d['id'],$d['kind'],$d['target'],$d['lang'],$d['title'],$d['date'],
                $d['body'],$d['cover'],$d['excerpt'],$d['tags'],$d['seo'],$origin,$d['source'],$d['peer']??null]);
            cmsLinks($db,$d['id'],$d['body'],$d['cover'],false);
        }
        audit($db,null,'cms.import');
    });
}
function cmsFetch(PDO $db,array $m): void {
    $p=$m['source_path'];
    if (!preg_match('~^(?:20[0-9]{2}/[01][0-9]/)?[^/\\\\\x00-\x1f]+\.(?:png|webp|gif|jpe?g|pdf|mp4|docx?|pptx|xlsx)$~iD',$p)) throw new InvalidInput('path');
    $url='https://enak.gr/wp-content/uploads/'.implode('/',array_map('rawurlencode',explode('/',$p)));
    $tmp=tempnam(cmsFolder(),'wp');
    $out=fopen($tmp,'wb');
    try {
        $limit=str_ends_with(strtolower($p),'.mp4')?536870912:33554432;
        $curl=curl_init($url);
        curl_setopt_array($curl,[CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,
            CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>240,CURLOPT_MAXFILESIZE=>$limit,
            CURLOPT_USERAGENT=>'ENAK migration/1.0',CURLOPT_FAILONERROR=>true,
            CURLOPT_WRITEFUNCTION=>static function($ch,$buf) use($out,$limit) {
                if (ftell($out)+strlen($buf)>$limit) return 0;
                return fwrite($out,$buf);
            }]);
        $ok=curl_exec($curl);
        $status=curl_getinfo($curl,CURLINFO_RESPONSE_CODE);
        fclose($out);
        if (!$ok || $status!==200) throw new InvalidInput("HTTP $status");
        $values=cmsStore($tmp,$p,true);
        run($db,'UPDATE enak_cms_media SET storage=?,mime=?,bytes=?,webp=?,ext=?,revision=revision+1 WHERE id=? AND storage IS NULL',
            [...$values,$m['id']]);
    } finally {
        if (is_resource($out)) fclose($out);
        @unlink($tmp);
    }
}
function cmsRelease(PDO $db): void {
    $count=0;
    foreach (rows($db,"SELECT id,kind,target FROM enak_cms_entries WHERE revision=1 AND origin='wordpress' AND live=0 AND body<>''") as $d) {
        if ($d['kind']!=='article') continue;
        try {
            transaction($db,function() use($db,$d) {
                $entry=one($db,'SELECT * FROM enak_cms_entries WHERE id=? AND revision=1 FOR UPDATE',[$d['id']]);
                if (!$entry) throw new InvalidInput('changed');
                cmsLinks($db,$entry['id'],$entry['body'],$entry['cover'],true);
                run($db,'UPDATE enak_cms_entries SET live=1, revision=revision+1 WHERE id=?',[$entry['id']]);
                audit($db,null,'cms.release',$entry['id']);
            });
            $count++;
        } catch (InvalidInput $e) { echo "#{$d['id']} ".$e->getMessage()."\n"; }
    }
    echo "Δημοσιεύτηκαν $count εγγραφές.\n";
}
try {
    $cfg=settings();
    $db=database($cfg);
    ready($db);
    $cmd=$argv[1]??'status';
    if ($cmd==='install') {
        cmsSetup($db);
        cmsSeed($db);
    } elseif ($cmd==='fetch') {
        if (!extension_loaded('curl') || !extension_loaded('fileinfo') || !extension_loaded('zip')) throw new RuntimeException('extensions');
        $lock=fopen(cmsFolder().'/.import','c');
        if (!flock($lock,LOCK_EX|LOCK_NB)) throw new RuntimeException('busy');
        $after=max(0,(int)($argv[2]??0));
        $limit=max(1,min(5000,(int)($argv[3]??2000)));
        $failed=0;
        foreach (rows($db,"SELECT id,source_path FROM enak_cms_media WHERE storage IS NULL AND hidden=0 AND id>?
            AND source_path NOT REGEXP '[.](css|woff2)$' ORDER BY id LIMIT $limit",[$after]) as $m) {
            try { cmsFetch($db,$m); echo "OK #{$m['id']}\n"; }
            catch (InvalidInput $e) { $failed++;echo "SKIP #{$m['id']} ".$e->getMessage()."\n"; }
            usleep(180000);
        }
    } elseif ($cmd==='publish') cmsRelease($db);
    elseif ($cmd!=='status') throw new RuntimeException('usage');
    echo json_encode(one($db,'SELECT COUNT(*) AS entries, SUM(live) AS live,
        (SELECT COUNT(*) FROM enak_cms_media WHERE storage IS NOT NULL) AS downloaded,
        (SELECT COUNT(*) FROM enak_cms_media WHERE storage IS NULL ) AS pending
        FROM enak_cms_entries'),JSON_THROW_ON_ERROR)."\n";
    if (!empty($failed)) exit(2);
} catch (Throwable $e) {
    fwrite(STDERR,"Η εισαγωγή σταμάτησε. ".get_class($e)." · ".basename($e->getFile())." #".$e->getLine()."\n");
    exit(1);
}
