<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') exit;
require __DIR__.'/../ilumadmin/import.php';

function checkImport(bool $condition,string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function rejectImport(callable $fn,string $message): void {
    try { $fn(); } catch (InvalidInput) { return; }
    throw new RuntimeException($message);
}

$root='https://enak.gr/wp-content/uploads/';
$www='https://www.enak.gr/wp-content/uploads/';
$path='2024/01/Φωτό 1.jpg';
$encoded='2024/01/'.rawurlencode('Φωτό 1.jpg');
checkImport(cmsMediaPath($path)===$encoded,'Greek path');
checkImport(cmsRedirect($www.$encoded.'?v=1#test',301)===$www.$encoded.'?v=1','encoded redirect');
foreach (['http://enak.gr/wp-content/uploads/p.jpg','https://example.org/wp-content/uploads/p.jpg',
    'https://enak.gr/', $root.'not-a-photo', $root.'2024/02/%2e%2e%2fp.jpg', $root.'2024/02/p.jpg%00.png'] as $url) {
    rejectImport(fn()=>cmsRedirect($url,301),'Rejected location was followed');
}

$tmp=tempnam(sys_get_temp_dir(),'enak');
if (!$tmp) throw new RuntimeException('test tmp');
try {
    foreach ([301,302,303,307,308] as $status) {
        $urls=[];
        cmsDownload($path,$tmp,static function($url,$out,$limit) use(&$urls,$status,$www) {
            $urls[]=$url;
            checkImport($limit===33554432,'size limit');
            if (count($urls)===1) {
                fwrite($out,'redirect page must be discarded');
                return [$status,$www.'2024/01/new.jpg'];
            }
            fwrite($out,'final');
            return [200,''];
        });
        checkImport($urls===[$root.$encoded,$www.'2024/01/new.jpg'],'redirect chain');
        checkImport(file_get_contents($tmp)==='final','redirect body leaked');
    }
    rejectImport(fn()=>cmsDownload($path,$tmp,fn($url)=>[301,$url]),'loop');
    rejectImport(fn()=>cmsDownload($path,$tmp,fn()=>[404,'']),'404');
    rejectImport(fn()=>cmsDownload($path,$tmp,fn()=>[301,'']),'missing location');
    $calls=0;
    $chain=static function() use (&$calls,$root) {
        $calls++;
        return [302,$root.$calls.'.jpg'];
    };
    rejectImport(fn()=>cmsDownload($path,$tmp,$chain),'too many redirects');
    checkImport($calls===4,'hop limit');
} finally { unlink($tmp); }
echo "OK\n";
