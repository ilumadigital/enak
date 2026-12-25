<?php
declare(strict_types=1);

function unavailable(): never
{
    http_response_code(503);
    if(PHP_SAPI==='cli'){
        fwrite(STDERR,"ENAK environment disabled\n");
        exit(1);
    }
    exit("ENAK environment disabled\n");
}

function guardRuntime(): void
{
    $env=enakSetting('ENAK_ENV');
    if(PHP_VERSION_ID<80300 || !in_array($env,['local','staging','iluma'],true))unavailable();
    if($env==='iluma'){
        if((PHP_SAPI!=='cli' && !isIluma()) || enakSetting('ENAK_PAYMENTS'))unavailable();
        return;
    }
    if(PHP_SAPI==='cli')return;
    if($env==='local'){
        if(PHP_SAPI!=='cli-server'||!in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true))unavailable();
        return;
    }
    $origin=(string)enakSetting('ENAK_ORIGIN');
    $hash=(string)enakSetting('ENAK_STAGE_HASH');
    if(!preg_match('~^https://[a-z0-9.-]+$~D',$origin) || empty($_SERVER['HTTPS']) ||
        $_SERVER['HTTPS']==='off' || $origin!=='https://'.($_SERVER['HTTP_HOST']??'') ||
        password_get_info($hash)['algo']===null)unavailable();

    // Only the authenticated gateway notification endpoint bypasses the staging wall.
    if($_SERVER['REQUEST_METHOD']==='POST' && $_SERVER['REQUEST_URI']==='/payment/notify/')return;
    if(($_SERVER['PHP_AUTH_USER']??'')!=='preview' ||
        !password_verify((string)($_SERVER['PHP_AUTH_PW']??''),$hash)){
        header('WWW-Authenticate: Basic realm="ENAK staging"');
        http_response_code(401);
        exit("Private staging\n");
    }
}
guardRuntime();
