<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli' && !defined('WASM_TEST')) exit;
$docs=json_decode(file_get_contents(__DIR__.'/../src/edition.json'),true,12,JSON_THROW_ON_ERROR);
foreach ($docs as $versions) foreach ($versions as $language=>$post) {
    $_SERVER['REQUEST_URI']=substr($post['url'],strlen('https://enak.gr'));
    $_GET=$language==='en'?['lang'=>'en']:[];
    ob_start();
    require __DIR__.'/../edition.php';
    $html=ob_get_clean();
    $head=explode('</head>',$html,2)[0];
    foreach (['<html lang="'.$language.'">','<title>'.htmlspecialchars($post['seoTitle']).'</title>',
        'rel="canonical" href="'.$post['url'].'"',htmlspecialchars($post['ogTitle']),htmlspecialchars($post['ogDescription'])] as $expected)
        if (!str_contains($head,$expected)) throw new RuntimeException($expected);
    if (substr_count($head,'rel="alternate"')!==2 || substr_count($head,'<title>')!==1) throw new RuntimeException('links');
}
echo "PASS HTML metadata for four article URLs\n";
