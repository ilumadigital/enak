<?php
declare(strict_types=1);
// Public, session-free, read-only view. No metadata for unattached or draft-only media.
ini_set('display_errors','0');
header('X-Content-Type-Options: nosniff');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    if (($_SERVER['HTTPS']??'')!=='on' || !in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)) throw new Exception();
    require __DIR__.'/ilumadmin/core.php';
    require __DIR__.'/ilumadmin/content.php';
    $cfg=settings();
    if ($cfg['safe_mode']) throw new Exception();
    $db=database($cfg);
    unset($cfg);
    $visible='m.hidden=0 AND m.storage IS NOT NULL AND (m.site_asset=1 OR EXISTS
        (SELECT 1 FROM enak_cms_links l JOIN enak_cms_entries e ON e.id=l.entry_id WHERE l.media_id=m.id AND e.live=1))';
    if (isset($_GET['media'])) {
        $file=one($db,"SELECT m.* FROM enak_cms_media m WHERE m.id=? AND $visible",[(int)$_GET['media']]);
        if (!$file) throw new Exception();
        cmsSend($file);
    }
    if (isset($_GET['entry'])) {
        $data=one($db,'SELECT id,body,seo FROM enak_cms_entries WHERE id=? AND live=1',[(int)$_GET['entry']]);
        if (!$data) throw new Exception();
    } else {
        $data=['entries'=>rows($db,'SELECT id,kind,target,lang,title,posted,cover,excerpt,tags,peer,
                CASE WHEN kind=\'article\' THEN source_url END AS original, CASE WHEN kind IN (\'page\',\'guide\') THEN body END AS intro FROM enak_cms_entries WHERE live=1 ORDER BY posted DESC,id DESC'),
            'media'=>rows($db,"SELECT m.id,m.title,m.alt,m.mime,IF(m.site_asset,m.source_path,NULL) AS path,
                IF(m.site_asset,m.variant_path,NULL) AS alias FROM enak_cms_media m WHERE $visible")];
    }
    if (isset($data['entries'])) {
        foreach ($data['entries'] as &$row) $row['original']=rawurldecode($row['original']??'');
        unset($row);
    }
    echo json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
} catch (Throwable) { http_response_code(404); echo '{}'; }
