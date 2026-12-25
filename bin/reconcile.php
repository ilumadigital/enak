<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/core.php';
require ROOT.'/app/commerce.php';
check(PHP_SAPI==='cli');
if ((int)sql("SELECT GET_LOCK('enak_reconciliation',0)")->fetchColumn()!==1)exit(0);
$errors=0;
try {
    sql('DELETE FROM limits_log WHERE until_time<?',[time()]);
    if(enakSetting('ENAK_ENV')==='local'){
        echo 'Released local holds: '.expireLocalHolds().PHP_EOL;
    } elseif (sandboxEnabled()) {
        $queue=sql("SELECT p.ref,g.attempt_id FROM gateway_orders g JOIN attempts a ON a.id=g.attempt_id
            JOIN purchases p ON p.ref=a.ref WHERE g.phase IN ('ready','uncertain','starting') AND p.state='pending'
            AND a.provider='xpay-test' AND g.next_check<=? ORDER BY g.next_check LIMIT 10",[time()])->fetchAll();
        foreach($queue as $r){
            try {reconcileHosted($r['ref'],sandboxClient(),sandboxAccount());}
            catch(Throwable){
                $errors++;
                sql('UPDATE gateway_orders SET next_check=?,checks=checks+1 WHERE attempt_id=?',[time()+300,$r['attempt_id']]);
                audit('hpp-review',$r['ref']);
            }
        }
        echo count($queue)." checked, $errors need review".PHP_EOL;
    }
} finally {sql("SELECT RELEASE_LOCK('enak_reconciliation')");}
exit($errors?1:0);
