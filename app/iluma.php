<?php
declare(strict_types=1);

const ILUMA_DOMAIN='enak.iluma.gr';

function ilumaPrivate(): string
{
    $root=realpath(dirname(__DIR__));
    // Keep a checkout nested inside public_html from writing into another web directory.
    $boundary=explode('/public_html/', $root.'/',2)[0];
    return ($boundary===$root.'/' ? dirname($root) : $boundary).'/.enak-iluma';
}

function ilumaSettings(bool $setup=false):bool
{
    $file=ilumaPrivate().'/runtime.json';
    if($setup && PHP_SAPI==='cli' && !is_file($file))$file=ilumaPrivate().'/pending.json';
    if(!is_file($file))return false;
    if(is_link($file) || (fileperms($file)&0077)!==0)throw new RuntimeException('Private settings');
    $values=json_decode(file_get_contents($file),true,8,JSON_THROW_ON_ERROR);
    foreach(['ENAK_DSN','ENAK_USER','ENAK_PASSWORD','ENAK_KEY'] as $name){
        if(!is_string($values[$name]??null))throw new RuntimeException('Missing setting');
        putenv($name.'='.$values[$name]);
    }
    putenv('ENAK_STORAGE='.ilumaPrivate().'/storage');
    putenv('ENAK_ENV=iluma');
    putenv('ENAK_PAYMENTS=');
    return true;
}

function isIluma():bool
{
    return defined('ILUMA_WEB') && ILUMA_WEB;
}

function isCatalogueOnly():bool
{
    return defined('CATALOGUE_ONLY') && CATALOGUE_ONLY;
}

// No automatic database creation, public installer or default account.
function ilumaMode():void
{
    $host=strtolower($_SERVER['HTTP_HOST']??'');
    $env=getenv('ENAK_ENV');
    $enabled=$host===ILUMA_DOMAIN && (!$env || $env==='iluma');
    define('ILUMA_WEB',$enabled);
    if(!$enabled){
        define('CATALOGUE_ONLY',false);
        return;
    }
    if(empty($_SERVER['HTTPS']) || $_SERVER['HTTPS']==='off'){
        header('Location: https://'.ILUMA_DOMAIN.$_SERVER['REQUEST_URI'],true,308);
        exit;
    }
    if(!$env && !getenv('ENAK_DSN') && !getenv('ENAK_KEY') && !getenv('ENAK_STORAGE')){
        define('CATALOGUE_ONLY',!ilumaSettings());
    } else {
        define('CATALOGUE_ONLY',false);
    }
}
