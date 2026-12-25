<?php
function submitSample(string $ref): void {
    check(isset($_SESSION['owned'][$ref]),'denied');
    $f=$_FILES['sample']??null;
    check($f && $f['error']===0 && $f['size']<=250000 && is_uploaded_file($f['tmp_name']));
    $bytes=file_get_contents($f['tmp_name']);
    // In this preview accept only the supplied synthetic specimen.
    check($bytes==="ENAK TEST DOCUMENT\n");
    $id=token();$dir=STORE.'/documents';
    if(!is_dir($dir))mkdir($dir,0700);
    $path=$dir.'/'.$id;
    try{
        tx(function()use($id,$path,$bytes,$ref){
            $p=row("SELECT p.ref FROM purchases p JOIN students s ON s.ref=p.ref WHERE p.ref=? AND p.state='paid' AND s.dossier='pending' FOR UPDATE",[$ref]);
            check((bool)$p,'denied');
            check(!row('SELECT id FROM documents WHERE ref=?',[$ref]));
            check((bool)file_put_contents($path,seal($bytes),LOCK_EX));
            sql("INSERT INTO documents VALUES(?,?,'sample',?)",[$id,$ref,time()]);
            audit('sample-received',$ref);
        });
    }catch(Throwable $e){if(is_file($path))unlink($path);throw $e;}
}
function downloadSample(string $id):never{
    need('students');
    $doc=row('SELECT * FROM documents WHERE id=?',[$id]);
    check((bool)$doc,'denied');
    $bytes=unseal(file_get_contents(STORE.'/documents/'.$doc['id']));
    audit('sample-download',$doc['ref']);
    ob_end_clean();
    header('Content-Type: text/plain');
    header('Content-Disposition: attachment; filename=sample.txt');
    exit($bytes);
}
