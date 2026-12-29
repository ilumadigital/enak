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
function cmsMediaPath(string $path): string {
    if (!preg_match('~\A(?:20[0-9]{2}/(?:0[1-9]|1[0-2])/)?[^/\\\\%?#\x00-\x1f\x7f]+\.(?:png|webp|gif|jpe?g|pdf|mp4|docx?|pptx|xlsx)\z~i',$path)) {
        throw new InvalidInput('invalid upload path');
    }
    return implode('/',array_map('rawurlencode',explode('/',$path)));
}
function cmsRedirect(string $next,int $status): string {
    // CURLINFO_REDIRECT_URL resolves relative Location headers. Rebuild the URL
    // from trusted components instead of passing the server's Location to cURL.
    if (!preg_match('~\Ahttps://((?:www\.)?enak\.gr)(?::443)?/wp-content/uploads/([^?#]+)(\?[^#\x00-\x20\x7f]*)?(?:#.*)?\z~i',$next,$parts)) {
        throw new InvalidInput("HTTP $status redirect outside HTTPS uploads");
    }
    $path=cmsMediaPath(rawurldecode($parts[2]));
    return 'https://'.strtolower($parts[1]).'/wp-content/uploads/'.$path.($parts[3]??'');
}
function cmsDownload(string $path,string $tmp,callable $request): void {
    $url='https://enak.gr/wp-content/uploads/'.cmsMediaPath($path);
    $limit=str_ends_with(strtolower($path),'.mp4')?536870912:33554432;
    $seen=[];
    for ($hop=0; ; $hop++) {
        if (isset($seen[$url])) throw new InvalidInput('redirect loop');
        $seen[$url]=true;
        // Truncate between requests so a redirect's HTML cannot prefix the file.
        $out=fopen($tmp,'wb');
        if (!$out) throw new RuntimeException('open');
        try { [$status,$next]=$request($url,$out,$limit); }
        finally { fclose($out); }
        if ($status===200) return;
        if (!in_array($status,[301,302,303,307,308],true)) throw new InvalidInput("HTTP $status");
        if ($hop>=3) throw new InvalidInput('redirect limit');
        if ($next==='') throw new InvalidInput("HTTP $status missing Location");
        $url=cmsRedirect($next,$status);
    }
}
function cmsRequest(string $url,$out,int $limit): array {
    $curl=curl_init($url);
    if (!$curl || !curl_setopt_array($curl,[
        CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,
        CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>240,CURLOPT_MAXFILESIZE=>$limit,
        CURLOPT_USERAGENT=>'ENAK migration/1.1',CURLOPT_FAILONERROR=>true,
        CURLOPT_WRITEFUNCTION=>static function($ch,$buf) use($out,$limit) {
            if (ftell($out)+strlen($buf)>$limit) return 0;
            return fwrite($out,$buf);
        }
    ])) throw new RuntimeException('curl setup');
    $ok=curl_exec($curl);
    $status=(int)curl_getinfo($curl,CURLINFO_RESPONSE_CODE);
    if (!$ok && $status<400) throw new InvalidInput('cURL '.curl_errno($curl));
    return [$status,(string)curl_getinfo($curl,CURLINFO_REDIRECT_URL)];
}
function cmsFetch(PDO $db,array $m): void {
    $p=$m['source_path'];
    $tmp=tempnam(cmsFolder(),'wp');
    if ($tmp===false) throw new RuntimeException('temp');
    try {
        try {
            cmsDownload($p,$tmp,'cmsRequest');
        } catch (InvalidInput $error) {
            // Only use a WordPress variant already mapped to this exact photo.
            if ($m['variant_path']!==$p.'.webp' || !preg_match('/\.(jpe?g|png)$/iD',$p)
                || !preg_match('/^(HTTP (30[12378]|404|410)\b|redirect loop)/',$error->getMessage())) throw $error;
            cmsDownload($m['variant_path'],$tmp,'cmsRequest');
        }
        clearstatcache(true,$tmp);
        // An image optimizer may return WebP for a JPEG URL. cmsStore still
        // validates the content, dimensions and size, including for variants.
        $name=$p;
        if (preg_match('/\.(jpe?g|png|gif|webp)$/iD',$p)) {
            $info=@getimagesize($tmp);
            $ext=match ($info['mime']??'') {
                'image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp',
                default=>throw new InvalidInput('HTTP 200 invalid image')
            };
            $name='image.'.$ext;
        }
        $values=cmsStore($tmp,$name,true);
        run($db,'UPDATE enak_cms_media SET storage=?,mime=?,bytes=?,webp=?,ext=?,revision=revision+1 WHERE id=? AND storage IS NULL',
            [...$values,$m['id']]);
    } finally { @unlink($tmp); }
}
function cmsImportStatus(PDO $db): array {
    $stats=one($db,'SELECT COUNT(*) AS entries, COALESCE(SUM(live),0) AS live,
        (SELECT COUNT(*) FROM enak_cms_media WHERE storage IS NOT NULL) AS downloaded,
        (SELECT COUNT(*) FROM enak_cms_media WHERE storage IS NULL) AS pending,
        (SELECT COUNT(*) FROM enak_cms_media WHERE site_asset=1 AND storage IS NULL) AS site_pending
        FROM enak_cms_entries');
    $articles=one($db,"SELECT COUNT(*) AS candidates, COUNT(DISTINCT blocked.entry_id) AS blocked
        FROM enak_cms_entries e LEFT JOIN (
            SELECT DISTINCT l.entry_id FROM enak_cms_links l
            JOIN enak_cms_media m ON m.id=l.media_id JOIN enak_cms_entries a ON a.id=l.entry_id
            WHERE m.storage IS NULL OR m.hidden=1 OR (m.id=a.cover AND COALESCE(m.mime,'') NOT LIKE 'image/%')
        ) blocked ON blocked.entry_id=e.id
        WHERE e.kind='article' AND e.revision=1 AND e.origin='wordpress' AND e.live=0 AND e.body<>''");
    $stats['articles_ready']=(int)$articles['candidates']-(int)$articles['blocked'];
    $stats['articles_blocked']=(int)$articles['blocked'];
    return $stats;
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
// The CLI regression test loads the functions without opening the real database.
if (realpath($_SERVER['SCRIPT_FILENAME']??'')!==__FILE__) return;
try {
    $cfg=settings();
    $db=database($cfg);
    ready($db);
    $cmd=$argv[1]??'status';
    if ($cmd==='install') {
        cmsSetup($db);
        cmsSeed($db);
    } elseif ($cmd==='edition2027') {
        echo 'Drafts: '.cmsEditionDrafts($db).PHP_EOL;
    } elseif ($cmd==='fetch') {
        if (!extension_loaded('curl') || !extension_loaded('fileinfo') || !extension_loaded('zip')) throw new RuntimeException('extensions');
        $lock=fopen(cmsFolder().'/.import','c');
        if (!flock($lock,LOCK_EX|LOCK_NB)) throw new RuntimeException('busy');
        $after=max(0,(int)($argv[2]??0));
        $limit=max(1,min(5000,(int)($argv[3]??2000)));
        $failed=0;
        $reasons=[];
        foreach (rows($db,"SELECT id,source_path,variant_path FROM enak_cms_media WHERE storage IS NULL AND hidden=0 AND id>?
            AND source_path NOT REGEXP '[.](css|woff2)$' ORDER BY id LIMIT $limit",[$after]) as $m) {
            try { cmsFetch($db,$m); echo "OK #{$m['id']}\n"; }
            catch (InvalidInput $e) {
                $failed++;
                $reason=$e->getMessage();
                $reasons[$reason]=($reasons[$reason]??0)+1;
                echo "SKIP #{$m['id']} $reason\n";
            }
            usleep(180000);
        }
        if ($failed) echo 'SKIP_TOTALS '.json_encode($reasons,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)."\n";
    } elseif ($cmd==='publish') cmsRelease($db);
    elseif ($cmd!=='status') throw new RuntimeException('usage');
    echo json_encode(cmsImportStatus($db),JSON_THROW_ON_ERROR)."\n";
    if (!empty($failed)) exit(2);
} catch (Throwable $e) {
    fwrite(STDERR,"Η εισαγωγή σταμάτησε. ".get_class($e)." · ".basename($e->getFile())." #".$e->getLine()."\n");
    exit(1);
}
