<?php
require dirname(__DIR__).'/app/core.php';
check(str_ends_with(sql('SELECT DATABASE()')->fetchColumn(),'_test'));
if(!is_dir(STORE.'/books'))mkdir(STORE.'/books',0700);
$file=STORE.'/books/test-only.pdf';
check(!file_exists($file));
file_put_contents($file,"%PDF-1.4\n% ENAK private test payload\n%%EOF");
file_put_contents(STORE.'/test-books.csv',"sku,title,asset,cents\nSET01,Test Edition,test-only.pdf,1690\n");
