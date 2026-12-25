<?php
declare(strict_types=1);

function currentRate(string $course, bool $lock=false): array
{
    $rate = row('SELECT revision,discount_percent,upgrade_cents FROM course_rates WHERE course=? ORDER BY revision DESC LIMIT 1'.($lock?' FOR UPDATE':''), [$course]);
    if ($rate) return $rate;
    $demo = enakSetting('ENAK_ENV') === 'local';
    return [
        'revision'=>0,
        'discount_percent'=>$demo && $course==='pool' ? 30 : 0,
        'upgrade_cents'=>$demo && $course==='aid' ? 6000 : 0
    ];
}

function saveRate(string $course, int $revision, int $value): void
{
    need('schedule');
    check(in_array($course,['pool','aid'],true) && $value>=0 && $value<=($course==='pool'?99:999999));
    tx(function() use ($course,$revision,$value) {
        sql('INSERT INTO course_rates VALUES(?,0,?,?,?) ON DUPLICATE KEY UPDATE course=course',
            [$course,$course==='pool' && enakSetting('ENAK_ENV')==='local'?30:0,$course==='aid' && enakSetting('ENAK_ENV')==='local'?6000:0,time()]);
        $rate=currentRate($course,true);
        check($rate['revision']===$revision,'changed');
        sql('INSERT INTO course_rates VALUES(?,?,?,?,?)',[$course,$revision+1,$course==='pool'?$value:0,$course==='aid'?$value:0,time()]);
        audit('rate-revision',$course.'-'.($revision+1));
    });
}

function classTerms(int $id): array
{
    return row('SELECT * FROM class_terms WHERE class_id=?',[$id]) ??
        ['venue'=>'','instructor'=>'','cutoff'=>null,'offer_cents'=>null,'offer_from'=>null,'offer_until'=>null];
}

function pricedClass(array $class, array $terms, int $clock): ?array
{
    if (!$class['active'] || strtotime($class['starts'])<=$clock ||
        ($terms['cutoff']!==null && $terms['cutoff']<=$clock)) return null;
    $class['venue']=$terms['venue'];
    $class['instructor']=$terms['instructor'];
    $class['cutoff']=$terms['cutoff'];
    $class['base_tuition']=$class['tuition'];
    if ($terms['offer_from']!==null && $clock>=$terms['offer_from'] && $clock<$terms['offer_until']) {
        $class['tuition']=$terms['offer_cents'];
        $class['offer_until']=$terms['offer_until'];
    }
    return $class;
}

// Read all visible classes and the seat counts from a single consistent query.
function catalogue(?string $course=null): array
{
    $now=time();
    $args=[$now,date('Y-m-d H:i:s',$now)];
    $where='';
    if ($course!==null) {
        $where=' AND c.course=?';
        $args[]=$course;
    }
    $rows=sql("SELECT c.*, COALESCE(t.venue,'') venue,COALESCE(t.instructor,'') instructor,
        t.cutoff,t.offer_cents,t.offer_from,t.offer_until,
        (SELECT COUNT(*) FROM holds h WHERE h.class_id=c.id AND
            (h.phase='booked' OR (h.phase='held' AND h.expires>?))) occupied
        FROM classes c LEFT JOIN class_terms t ON c.id=t.class_id
        WHERE c.active=1 AND c.starts>? $where ORDER BY c.starts,c.id",$args);
    $visible=[];
    foreach ($rows as $item) {
        $c=pricedClass($item,$item,$now);
        if ($c) {
            $c['seats']=max(0,$c['capacity']-$c['occupied']);
            $visible[]=$c;
        }
    }
    return $visible;
}

function localMinute(string $value): ?int
{
    if ($value==='') return null;
    $dt=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i',$value);
    check($dt && $dt->format('Y-m-d\TH:i')===$value);
    return $dt->getTimestamp();
}

function saveClasses(array $input): array
{
    need('schedule');
    $number=static function(string $key,int $max,int $min=0) use ($input): int {
        $n=filter_var($input[$key]??null,FILTER_VALIDATE_INT);
        check($n!==false && $n>=$min && $n<=$max);
        return $n;
    };
    $id=$number('id',PHP_INT_MAX);
    $course=$input['course'];
    $when=localMinute($input['starts']);
    $amount=$number('tuition',999999,1);
    $cap=$number('capacity',999,1);
    $fee=$number('fee',999999);
    $weeks=$id ? 1 : $number('weeks',26,1);
    check(in_array($course,['beach','pool','aid'],true) && $when>time());
    $excluded=[];
    foreach (preg_split('/[\s,]+/',trim($input['omit']??''),-1,PREG_SPLIT_NO_EMPTY) as $day) {
        localMinute($day.'T12:00');
        $excluded[]=$day;
    }
    $cutoff=localMinute($input['cutoff']??'');
    check(!$cutoff || $cutoff<=$when);
    $start=localMinute($input['offer_from']??'');
    $end=localMinute($input['offer_until']??'');
    $promo=($input['offer_cents']??'')!==''?$number('offer_cents',$amount-1,1):null;
    check(($promo===null && !$start && !$end) || ($promo && $start && $end && $start<$end && $end<=($cutoff??$when)));
    $venue=trim($input['venue']??'');
    $teacher=trim($input['instructor']??'');
    check(strlen($venue)<=100 && strlen($teacher)<=100);
    return tx(function() use ($when,$weeks,$excluded,$id,$input,$course,$cap,$amount,$fee,$venue,$teacher,$cutoff,$promo,$start,$end) {
        global $db;
        $saved=[];
        for ($i=0;$i<$weeks;$i++) {
            $starts=strtotime("+$i weeks",$when);
            if (!$id && in_array(date('Y-m-d',$starts),$excluded,true)) continue;
            $values=[$course,date('Y-m-d H:i:s',$starts),$cap,$amount,$fee];
            if ($id) {
                $c=row('SELECT * FROM classes WHERE id=? FOR UPDATE',[$id]);
                check($c && $c['course']===$course && $c['revision']===(int)$input['rev'] &&
                    $cap>=$c['capacity']-available($c),'changed');
                if (!row('SELECT 1 FROM class_versions WHERE class_id=? AND revision=?',[$id,$c['revision']])) {
                    sql('INSERT INTO class_versions VALUES(?,?,?,?)',[$id,$c['revision'],time(),encode($c+classTerms($id))]);
                }
                sql('UPDATE classes SET course=?,starts=?,capacity=?,tuition=?,fee=?,revision=revision+1 WHERE id=?',[...$values,$id]);
                $classId=$id;
            } else {
                try {
                    sql('INSERT INTO classes(course,starts,capacity,tuition,fee) VALUES(?,?,?,?,?)',$values);
                } catch (PDOException $e) {
                    if (($e->errorInfo[1]??null)===1062) throw new DomainException('duplicate-class');
                    throw $e;
                }
                $classId=(int)$db->lastInsertId();
            }
            $deadline=$cutoff?strtotime("+$i weeks",$cutoff):null;
            sql('DELETE FROM class_terms WHERE class_id=?',[$classId]);
            sql('INSERT INTO class_terms VALUES(?,?,?,?,?,?,?)',[$classId,$venue,$teacher,$deadline,$promo,$start,$end]);
            $current=row('SELECT * FROM classes WHERE id=?',[$classId]);
            sql('INSERT INTO class_versions VALUES(?,?,?,?)',[$classId,$current['revision'],time(),encode($current+classTerms($classId))]);
            audit('class-revision',$classId.'-'.$current['revision']);
            $saved[]=$classId;
        }
        check(count($saved)>0);
        return $saved;
    });
}
