#!/usr/bin/env bash
# All arguments except commits are private local paths. Never run on a hosted DB.
set -euo pipefail
umask 077
[[ "$ENAK_ENV" = staging && "$ENAK_ORIGIN" = https://localhost && -z "${ENAK_PAYMENTS:-}" ]]
[[ "$ENAK_DSN" =~ ^mysql:host=127\.0\.0\.1\; && "$ENAK_DSN" =~ dbname=[a-zA-Z0-9_]+_test($|\;) ]]
: "${APPROVED_MEDIA_DIR:?}" "${ENAK_STORAGE:?}"
[[ -d "$ENAK_STORAGE" && -z "$(ls -A "$ENAK_STORAGE")" ]]
php_cli=${TEST_PHP:-php}
"$php_cli" -r 'require "app/core.php";check(!row("SHOW TABLES"));'
work=$(mktemp -d)
bash bin/release.sh "${1:?previous revision}" "$work/A"
bash bin/release.sh "${2:?candidate revision}" "$work/B"
(
    cd "$work/A"
    "$php_cli" bin/install.php
    "$php_cli" bin/media.php --import "$APPROVED_MEDIA_DIR"
    openssl rand -hex 21 | "$php_cli" bin/staff.php operator owner 2>/dev/null
)
# Staging test harness only. No simulator, network transport or real payment.
seed_probe() {
    (cd "$work/current" && "$php_cli" -r '
        require "app/core.php";require "app/commerce.php";
        $rev=(int)$argv[1];
        if($rev===1)sql("INSERT INTO classes(course,starts,capacity,tuition) VALUES(?,?,5,10000)",["beach",date("Y-m-d H:i:s",time()+86400)]);
        $ref=token();
        $customer=seal(encode(["name"=>"Test","email"=>"test@example.test"]));
        sql("INSERT INTO purchases VALUES(?,?,?,?,?,?,?,?,?)",[$ref,token(),$customer,encode(price([1])),10000,"paid",time(),"el","test"]);
        sql("INSERT INTO students VALUES(?,?,?)",[$ref,"pending",time()]);
        sql("INSERT INTO holds VALUES(?,?,?,?)",[$ref,1,"booked",time()]);
        sql("INSERT INTO versions VALUES(?,?,?,?)",["probe","el",$rev,encode(["title"=>"Version ".$rev])]);
        file_put_contents(STORE."/upload-".$rev,seal($ref));
    ' "$1")
}
for step in A1 B2 A2 B3; do
    version=${step:0:1}
    count=${step:1:1}
    (cd "$work/$version";sha256sum --quiet -c MANIFEST.sha256; "$php_cli" bin/install.php; "$php_cli" bin/preflight.php)
    ln -s "$work/$version" "$work/next"
    mv -Tf "$work/next" "$work/current"
    if [[ "$step" == A1 || "$step" == B2 ]];then seed_probe "$count";fi
    if [[ "$step" == B3 ]];then count=2;fi
    (cd "$work/current" && "$php_cli" -r '
        require "app/core.php";
        for($i=1;$i<=(int)$argv[1];$i++){
            $ref=unseal(file_get_contents(STORE."/upload-".$i));
            $p=row("SELECT p.* FROM purchases p JOIN students s ON p.ref=s.ref WHERE p.ref=?",[$ref]);
            check($p && $p["cents"]===10000 && $p["state"]==="paid" && json_decode(unseal($p["customer"]),true)["name"]==="Test");
            check(sql("SELECT body FROM versions WHERE slug=? AND locale=? AND revision=?",["probe","el",$i])->fetchColumn()===encode(["title"=>"Version ".$i]));
        }
    ' "$count")
    if [[ -n "${LOOPBACK_PROBE:-}" ]];then bash "$LOOPBACK_PROBE" "$work/current/public";fi
    echo "$step persisted $count record sets"
done
