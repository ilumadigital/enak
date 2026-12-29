<?php
declare(strict_types=1);
// Approved metadata for social previews without JavaScript. No access to private drafts.
$slug=trim((string)parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH),'/');
$edition=json_decode(file_get_contents(__DIR__.'/ilumadmin/edition.json'),true,12,JSON_THROW_ON_ERROR);
foreach ($edition as $pair) {
    if (!in_array($slug,[$pair['en']['slug'],$pair['el']['slug']],true)) continue;
    $lang=$slug===$pair['en']['slug'] && ($slug!==$pair['el']['slug'] || ($_GET['lang']??'')==='en')?'en':'el';
    $a=$pair[$lang];
    $safe=static fn(string $text): string=>htmlspecialchars($text,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
    $meta='<title>'.$safe($a['seoTitle']).'</title>';
    $meta.='<meta data-page-meta name="description" content="'.$safe($a['description']).'">';
    $meta.='<link data-page-meta rel="canonical" href="'.$safe($a['url']).'">';
    foreach ($pair as $code=>$translation)
        $meta.='<link data-page-meta rel="alternate" hreflang="'.$safe($code).'" href="'.$safe($translation['url']).'">';
    foreach (['type'=>'article','title'=>$a['ogTitle'],'description'=>$a['ogDescription'],'url'=>$a['url'],
        'locale'=>$lang==='en'?'en_GB':'el_GR','image'=>'https://enak.gr/content.php?media='.$a['cover'],
        'image:alt'=>$a['alt']] as $name=>$value)
        $meta.='<meta data-page-meta property="og:'.$name.'" content="'.$safe($value).'">';
    $html=file_get_contents(__DIR__.'/index.html');
    $html=preg_replace_callback('~<title>[^<]*</title>~',static fn()=>$meta,$html,1);
    header('Content-Type: text/html; charset=UTF-8');
    echo str_replace('<html lang="el">','<html lang="'.$lang.'">',$html);
    return;
}
http_response_code(404);
