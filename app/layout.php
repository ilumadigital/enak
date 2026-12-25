<!doctype html>
<html lang="<?=$lang?>"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?=h($title)?> · ENAK</title>
<meta name="description" content="<?=h(($copy['meta']??'')?:(($copy['summary']??'')?:$title))?>">
<?php
$identity=$admin?[]:($slug===''?$copy:pageData('home',$lang));
$navigation=array_intersect_key(array_flip($identity['menu']??[]),$pages);
foreach($navigation as $id=>$pos)$navigation[$id]=$pages[$id];
$navigation+=$pages;
$isArticle=str_starts_with($slug,'stories/');
$translated=!$isArticle || isset(archivePages(t('en','el'))[$slug]);
if(isset($pages[$slug])): ?>
<link rel="canonical" href="https://enak.gr<?=url($slug)?>">
<meta property="og:title" content="<?=h($title)?>">
<?php if($translated): ?>
<link rel="alternate" hreflang="el" href="https://enak.gr/<?=$slug?$slug.'/':''?>">
<link rel="alternate" hreflang="en" href="https://enak.gr/en/<?=$slug?$slug.'/':''?>">
<?php endif;endif ?>
<link rel="stylesheet" href="/site.css"><script defer src="/site.js"></script>
</head><body class="<?=$slug===''?'home':($admin?'admin':'inner')?>">
<a class="skip" href="#main"><?=t('Περιεχόμενο','Skip to content')?></a>
<header><a class="brand" href="<?=url()?>"><?php if($admin && isIluma()): ?><strong>ENAK</strong><?php else: ?><img src="<?=h(media('ENAK.png'))?>" alt="ENAK" width="64" height="64"><?php endif ?></a>
<?php if($admin): ?><b>ILUMADMIN</b><a href="/">ΕΝΑΚ</a>
<?php else: ?>
<details class="nav"><summary><i></i><?=t('Μενού','Menu')?></summary><nav>
<?php foreach($navigation as $id=>$text)if($id && !str_starts_with($id,'stories/'))echo linkTo($id,$text); ?>
</nav></details>
<div class="quick"><?=linkTo('courses',t('Σχολές','Courses')).linkTo('business',t('Υπηρεσίες','Services')).linkTo('e-class','eClass')?></div>
<a class="locale" lang="<?=t('en','el')?>" href="<?=h(t('/en','').urlForSwitch($translated?$slug:'stories'))?>"><?=t('EN','EL')?></a>
<a class="btn" href="<?=url('schedule')?>"><?=t('Εγγραφή','Register')?><span>→</span></a>
<?php endif ?></header>
<main id="main"><?=$body?></main>
<footer><div><b>ΕΝΑΚ</b><p><?=t('Ελληνική Ναυαγοσωστική Ακαδημία','Hellenic Lifeguard Academy')?></p><p><?=nl2br(h(($identity['footer']??'')?:"210 9575 470\ninfo@enak.gr"))?></p></div>
<?php if(!$admin): ?><div><?php foreach(array_slice($pages,1,7,true) as $k=>$v)echo linkTo($k,$v); ?></div>
<div><?php foreach(array_slice($pages,8,7,true) as $k=>$v)echo linkTo($k,$v); ?><?=linkTo('faq',t('Συχνές ερωτήσεις','FAQ')).linkTo('policies',t('Όροι και πολιτικές','Terms and policies')).linkTo('site-map',t('Χάρτης ιστοτόπου','Site map'))?><a href="https://shop.enak.gr/">eShop →</a></div><?php endif ?>
<small><?=t('Δοκιμαστικό περιβάλλον · Χωρίς πραγματικές χρεώσεις','Test environment · No real charges')?></small></footer>
</body></html>
<?php function urlForSwitch($slug){
    $query=array_intersect_key($_GET,array_flip(['id','course','ref','offer','book','group']));
    return '/'.($slug && $slug!=='404'?$slug.'/':'').($query?'?'.http_build_query($query):'');
} ?>
