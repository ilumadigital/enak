<?php
declare(strict_types=1);

if(!sandboxEnabled() || $_SERVER['REQUEST_METHOD']!=='POST' ||
    strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json'){
    http_response_code(404);
    exit;
}
try{
    $bytes=file_get_contents('php://input',false,null,0,65537);
    check(is_string($bytes) && strlen($bytes)<=65536);
    $notice=json_decode($bytes,true,24,JSON_THROW_ON_ERROR);
    check(is_array($notice));
    receiveNotice($notice,sandboxAccount());
    http_response_code(200);
} catch (DomainException|JsonException){
    http_response_code(400);
}
exit;
