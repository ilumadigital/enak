<?php
if($slug==='' && !empty($copy['notice']))echo '<section class="notice">'.nl2br(h($copy['notice'])).'</section>';
if(!empty($copy['article']) || !empty($copy['question']) || !empty($copy['cta'])): ?>
<section class="editorial">
<?php if(!empty($copy['article']))articleBlocks($copy['article']); ?>
<?php if(!empty($copy['question'])): ?><details><summary><?=h($copy['question'])?></summary><p><?=nl2br(h($copy['answer']))?></p></details><?php endif ?>
<?php if(!empty($copy['cta']) && isset($pages[$copy['destination']]))echo linkTo($copy['destination'],$copy['cta'],'btn'); ?>
<?php if(str_starts_with($slug,'stories/'))echo linkTo('stories',t('Όλες οι ιστορίες','All stories'),'line'); ?>
</section>
<?php endif ?>
