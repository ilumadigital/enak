#!/usr/bin/env bash
# No DB credentials or running server needed. Never read a real host configuration.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/public_html/app" "$work/.enak-iluma/storage"
cp app/iluma.php "$work/public_html/app/"
for rules in .htaccess public/.htaccess; do
    if grep -Eiv '^[[:space:]]*(#|$|Rewrite(Engine|Rule|Cond)[[:space:]])' "$rules"; then
        echo "Unexpected override in $rules" >&2
        exit 1
    fi
done
unset ENAK_ENV ENAK_DSN ENAK_KEY ENAK_USER ENAK_PASSWORD ENAK_STORAGE
"${TEST_PHP:-php}" -d disable_functions=putenv -r '
    require $argv[1]."/public_html/app/iluma.php";
    function ensure(bool $ok):void { if(!$ok)throw new RuntimeException("Shared host regression"); }
    ensure(!function_exists("putenv") && ilumaPrivate()===$argv[1]."/.enak-iluma");
    $config=["ENAK_DSN"=>"mysql:dbname=synthetic_test","ENAK_USER"=>"synthetic",
        "ENAK_PASSWORD"=>bin2hex(random_bytes(12)),"ENAK_KEY"=>bin2hex(random_bytes(32))];
    $file=ilumaPrivate()."/runtime.json";
    file_put_contents($file,json_encode($config,JSON_THROW_ON_ERROR));
    $_SERVER["HTTP_HOST"]="enak.iluma.gr";
    $_SERVER["HTTPS"]="on";
    ilumaMode();
    ensure(isIluma() && !isCatalogueOnly() && enakSetting("ENAK_ENV")==="iluma");
    foreach($config as $key=>$value)ensure(enakSetting($key)===$value);
    ensure(enakSetting("ENAK_PAYMENTS")==="" && getenv("ENAK_KEY")===false);
    echo "Shared host config without putenv OK\n";
' -- "$(realpath "$work")"
