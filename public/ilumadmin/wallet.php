<?php
declare(strict_types=1);

use Firebase\JWT\JWT;
use PKPass\PKPass;

// An informational academy pass. Personal IDs, licence numbers and portraits stay in MyENAK.
function exportCard(PDO $db,array $student): never {
    $id=number('id');
    $provider=choice('provider',['apple'=>true,'google'=>true]);
    $config=settings()['wallet'][$provider]??[];
    $award=array_column(studentAwards($db,$student['id']),null,'id')[$id]??null;
    if (!$award || ($config['enabled']??false)!==true || ($award['expires'] && $award['expires']<date('Y-m-d'))) throw new Denied();
    $serial=substr(hash_hmac('sha256','wallet:'.$id,masterKey()),0,32);
    $end=$award['expires']?date(DATE_ATOM,strtotime($award['expires'].' 23:59:59')):null;
    try {
        if ($provider==='apple') {
            $bytes=appleCard($config,$award,$serial,$end);
            header('Content-Type: application/vnd.apple.pkpass');
            header('Content-Disposition: attachment; filename="MyENAK.pkpass"');
            echo $bytes;
        } else {
            $url=googleCard($config,$award,$serial,$end);
            shell('Google Wallet','<main class="locked"><div class="brand">'.brand().'</div><h1>Google Wallet</h1>
                <p>Θα διαβιβαστούν ο τίτλος, οι ημερομηνίες και ένα αναγνωριστικό κάρτας.</p>
                <a class="button" rel="noreferrer noopener" href="'.e($url).'">Συνέχεια στο Google Wallet</a>
                <a href="?p=cards" class="link">Πίσω στις κάρτες</a></main>','gate');
        }
    } catch (Throwable) {
        throw new InvalidInput('Η εξαγωγή δεν είναι διαθέσιμη. Επικοινώνησε με τη γραμματεία.');
    }
    exit;
}
function appleCard(array $cfg,array $a,string $serial,?string $end): string {
    $dir=privateFolder();
    $path=$dir.'/wallet.p12';
    checkPrivate($path);
    $cert=file_get_contents($path);
    if (!openssl_pkcs12_read($cert,$keys,$cfg['password'])) throw new RuntimeException('p12');
    $pack=new PKPass();
    $pack->setCertificateString($cert);
    $pack->setCertificatePassword($cfg['password']);
    $pack->setTempPath($dir);
    $data=['formatVersion'=>1,'passTypeIdentifier'=>$cfg['pass_type'],'teamIdentifier'=>$cfg['team'],
        'serialNumber'=>$serial,'organizationName'=>'ΕΝΑΚ','description'=>'Κάρτα σχολής MyENAK','logoText'=>'MyENAK',
        'foregroundColor'=>'rgb(255,255,255)','backgroundColor'=>'rgb(18,51,61)','labelColor'=>'rgb(179,233,226)',
        'generic'=>['primaryFields'=>[['key'=>'title','label'=>'ΚΑΡΤΑ ΣΧΟΛΗΣ','value'=>$a['title']]],
            'secondaryFields'=>[['key'=>'issued','label'=>'ΕΚΔΟΣΗ','value'=>fmt($a['issued'],false)],
                ['key'=>'end','label'=>'ΛΗΞΗ','value'=>fmt($a['expires'],false)]],
            'backFields'=>[['key'=>'note','label'=>'ΕΝΑΚ','value'=>'Ενημερωτική κάρτα της σχολής. Για την τρέχουσα κατάσταση άνοιξε το MyENAK.']]]];
    if ($end) $data['expirationDate']=$end;
    $pack->setData($data);
    foreach (['icon','icon@2x','icon@3x'] as $name) $pack->addFile(dirname(__DIR__).'/myenak/'.$name.'.png',$name.'.png');
    return $pack->create();
}
function googleCard(array $cfg,array $a,string $serial,?string $end): string {
    $path=privateFolder().'/wallet-google.json';
    checkPrivate($path);
    $sa=json_decode(file_get_contents($path),true,32,JSON_THROW_ON_ERROR);
    $text=fn($v)=>['defaultValue'=>['language'=>'el-GR','value'=>$v]];
    $item=['id'=>$cfg['issuer'].'.enak_'.$serial,'classId'=>$cfg['issuer'].'.'.$cfg['class'],'state'=>'ACTIVE',
        'cardTitle'=>$text('MyENAK'),'header'=>$text($a['title']),'subheader'=>$text('Κάρτα σχολής'),
        'hexBackgroundColor'=>'#12333d','validTimeInterval'=>['start'=>['date'=>date(DATE_ATOM,strtotime($a['issued']))]],
        'textModulesData'=>[['id'=>'note','header'=>'ΕΝΑΚ','body'=>'Για την τρέχουσα κατάσταση άνοιξε το MyENAK.']]];
    if ($end) $item['validTimeInterval']['end']=['date'=>$end];
    $jwt=JWT::encode(['iss'=>$sa['client_email'],'aud'=>'google','typ'=>'savetowallet','iat'=>time(),'exp'=>time()+300,
        'origins'=>[$cfg['origin']],'payload'=>['genericObjects'=>[$item]]],$sa['private_key'],'RS256');
    return 'https://pay.google.com/gp/v/save/'.$jwt;
}
