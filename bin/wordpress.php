<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/core.php';
check(PHP_SAPI==='cli' && class_exists(XMLReader::class) && class_exists(DOMDocument::class));
check(isset($argv[1],$argv[2]) && is_file($argv[1]) && is_file($argv[2]));
$apply=($argv[3]??null)==='--apply';
$mapping=fopen($argv[2],'r');
check(fgetcsv($mapping,0,',','"','')===['post_id','locale','slug']);
$map=[];
while($record=fgetcsv($mapping,0,',','"','')){
    check(count($record)===3);
    [$id,$locale,$slug]=$record;
    check(ctype_digit($id) && (int)$id>0 && !isset($map[$id]) && in_array($locale,['el','en'],true));
    check(preg_match('/^[a-z0-9][a-z0-9-]{0,67}$/D',$slug)===1);
    $map[$id]=[$locale,'stories/'.$slug];
}
check((bool)$map);
libxml_use_internal_errors(true);
$reader=new XMLReader();
check($reader->open($argv[1],null,LIBXML_NONET|LIBXML_COMPACT));
$reader->setParserProperty(XMLReader::LOADDTD,false);
$reader->setParserProperty(XMLReader::SUBST_ENTITIES,false);
$count=['selected'=>count($map),'drafts'=>0,'unchanged'=>0,'conflicts'=>0,'ignored'=>0];
try {
tx(function() use ($reader,$map,$apply,&$count){
    while($reader->read()){
        check($reader->nodeType!==XMLReader::DOC_TYPE,'doctype');
        if($reader->nodeType!==XMLReader::ELEMENT || $reader->localName!=='item')continue;
        $item=$reader->expand();
        check($item instanceof DOMElement);
        $get=static function(string $field)use($item):string{
            foreach($item->childNodes as $n)if($n->nodeName===$field)return trim($n->textContent);
            return '';
        };
        $source=$get('wp:post_id');
        if(!isset($map[$source])){ $count['ignored']++;continue; }
        [$lang,$slug]=$map[$source];
        unset($map[$source]);
        check(in_array($get('wp:post_type'),['post','page'],true) && $get('wp:status')==='publish' && $get('wp:post_password')==='','restricted');
        $url=parse_url($get('link'));
        check(in_array($url['host']??'',['enak.gr','www.enak.gr'],true));
        $path=rawurldecode($url['path']??'');
        check(preg_match('~^/[\p{L}\p{M}0-9_/-]+/$~uD',$path)===1 && strlen($path)<=512 && !str_contains($path,'//'));
        $title=$get('title');
        $raw=$get('content:encoded');
        $text=preg_replace('~<(script|style|iframe|form)\b[^>]*>.*?</\1>~is','',$raw);
        $text=preg_replace('~<h[1-6]\b[^>]*>~i',"\n\n## ",$text);
        $text=preg_replace('~</(?:p|li|h[1-6]|div)>|<br\s*/?>~i',"\n\n",$text);
        $text=trim(html_entity_decode(strip_tags($text),ENT_QUOTES|ENT_HTML5,'UTF-8'));
        $body=encode(['title'=>$title,'article'=>$text,'summary'=>'','alt'=>'','video'=>'']);
        check($title!=='' && strlen($title)<=240 && $text!=='' && strlen($text)<=56000 && strlen($body)<=60000,'length');
        $checksum=hash('sha256',encode([$path,$lang,$slug,$title,$raw]));
        $old=row('SELECT source_hash FROM archive_entries WHERE source_id=?',[$source]);
        if($old){
            $count[hash_equals($old['source_hash'],$checksum)?'unchanged':'conflicts']++;
            continue;
        }
        check(!row('SELECT 1 FROM pages WHERE slug=? AND locale=?',[$slug,$lang]),'collision');
        sql('INSERT INTO archive_entries VALUES(?,?,?,?,?,?)',[$source,$path,$lang,$slug,$checksum,time()]);
        sql('INSERT INTO pages VALUES(?,?,1,NULL)',[$slug,$lang]);
        sql('INSERT INTO versions VALUES(?,?,1,?)',[$slug,$lang,$body]);
        $count['drafts']++;
    }
    check(!libxml_get_errors() && !$map,'incomplete-export');
    if(!$apply || $count['conflicts'])throw new RuntimeException('preview');
});

} catch(RuntimeException $e) {
    if($e->getMessage()!=='preview' || ($apply && !$count['conflicts']))throw $e;
}
echo encode(['mode'=>$count['conflicts']?'rollback':($apply?'import':'preview')]+$count).PHP_EOL;
if($count['conflicts'])exit(2);
