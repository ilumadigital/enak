<?php
declare(strict_types=1);

function archivePages(string $lang, bool $drafts=false): array
{
    if(isCatalogueOnly())return [];
    $version=$drafts?'p.revision':'p.published';
    $rows=sql("SELECT p.slug, JSON_UNQUOTE(JSON_EXTRACT(v.body,'$.title')) AS title FROM pages p
        LEFT JOIN archive_entries a ON p.slug=a.slug AND p.locale=a.locale
        JOIN versions v ON v.slug=p.slug AND v.locale=p.locale AND v.revision=$version
        WHERE p.locale=? AND p.slug LIKE 'stories/%' ORDER BY a.imported_at DESC,p.slug",[$lang]);
    $labels=[];
    foreach($rows as $item)$labels[$item['slug']]=$item['title'];
    return $labels;
}

function archivedTarget(string $path,string $language): ?string
{
    $entry=row('SELECT a.slug FROM archive_entries a JOIN pages p ON a.slug=p.slug AND a.locale=p.locale
        WHERE a.source_path=? AND a.locale=? AND p.published IS NOT NULL',[$path,$language]);
    return $entry?($language==='en'?'/en':'').'/'.$entry['slug'].'/':null;
}

function articleBlocks(string $body): void
{
    echo '<article class="article-text">';
    foreach(preg_split('/\R\s*\R/u',trim($body),-1,PREG_SPLIT_NO_EMPTY) as $block){
        if(str_starts_with($block,'## '))echo '<h2>'.h(substr($block,3)).'</h2>';
        else echo '<p>'.nl2br(h($block)).'</p>';
    }
    echo '</article>';
}
