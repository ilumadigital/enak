<?php
require dirname(__DIR__).'/app/core.php';
if(in_array('--fixtures',$argv,true))check(enakSetting('ENAK_ENV')==='local','denied');
check((int)sql("SELECT GET_LOCK('enak_schema',10)")->fetchColumn()===1);
try {
    sql('CREATE TABLE IF NOT EXISTS migrations (name VARCHAR(100) PRIMARY KEY, checksum CHAR(64)) ENGINE=InnoDB');
    foreach (glob(ROOT.'/migrations/*.sql') as $file) {
        $name=basename($file);
        $hash=hash_file('sha256',$file);
        $old=row('SELECT * FROM migrations WHERE name=?',[$name]);
        if ($old) {check(hash_equals($old['checksum'],$hash),'schema drift');continue;}
        foreach (explode(';',file_get_contents($file)) as $ddl) if(trim($ddl)) sql($ddl);
        sql('INSERT INTO migrations VALUES(?,?)',[$name,$hash]);
        echo "$name OK\n";
    }
    if(in_array('--fixtures',$argv,true) && !row("SELECT name FROM migrations WHERE name='local-demo'")){
        tx(function(){
            foreach ([['beach',34000,0,11],['pool',36000,5000,11],['aid',8000,0,12]] as [$c,$price,$fee,$day])
                foreach ([$day,$day+7] as $n)
                    sql('INSERT INTO classes(course,starts,capacity,tuition,fee) VALUES(?,?,?,?,?)',[$c,"2027-01-$n 10:00",8,$price,$fee]);
            sql("INSERT INTO migrations VALUES('local-demo','1')");
        });
    }
} finally {sql("SELECT RELEASE_LOCK('enak_schema')");}
