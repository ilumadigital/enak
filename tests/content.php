<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') exit;
define('IA_STUDENT',false);
require __DIR__.'/../ilumadmin/core.php';
require __DIR__.'/../ilumadmin/content.php';
require __DIR__.'/../ilumadmin/editor.php';
foreach (['super'=>true,'director'=>true,'office'=>false,'instructor'=>false] as $role=>$allowed) {
    $nav=pages(['role'=>$role],[]);
    foreach (['articles','media'] as $page) {
        if (isset($nav[$page])!==$allowed) throw new Exception('Access mismatch');
    }
}
if (array_values(cmsRefs('{{media:32}} {{media:7}} {{media:32}} {{media:../}}',7))!==[7,32]) throw new Exception('References');
if (isset(CMS_PAGES['home']) || count(CMS_PAGES)!==9) throw new Exception('Unexpected page slot');
echo "OK\n";
