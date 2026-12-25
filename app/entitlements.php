<?php
function privateBook(string $ref):string{
    check(isset($_SESSION['owned'][$ref]),'denied');
    $r=row("SELECT p.snapshot,g.asset FROM purchases p JOIN grants_private g ON p.ref=g.ref WHERE p.ref=? AND p.state='paid' AND g.revoked=0 AND g.expires>?",[$ref,time()]);
    check($r && preg_match('/^[a-zA-Z0-9_-]+\.pdf$/D',$r['asset'])===1 && (json_decode($r['snapshot'],true)['file']??'')===$r['asset'],'denied');
    $file=STORE.'/books/'.$r['asset'];
    check(is_file($file) && !is_link($file),'denied');
    audit('download',$ref);
    return $file;
}
function changeBook(string $ref,string $action):void{
    need('students');
    check(in_array($action,['reissue','revoke'],true));
    tx(function()use($ref,$action){
        $p=row("SELECT * FROM purchases WHERE ref=? AND state='paid' FOR UPDATE",[$ref]);
        check((bool)$p,'denied');
        $asset=json_decode($p['snapshot'],true)['file']??null;
        check((bool)$asset);
        if($action==='revoke')sql('UPDATE grants_private SET revoked=1 WHERE ref=? AND asset=?',[$ref,$asset]);
        else sql('UPDATE grants_private SET expires=?,revoked=0 WHERE ref=? AND asset=?',[time()+86400,$ref,$asset]);
        audit('book-'.$action,$ref);
    });
}
