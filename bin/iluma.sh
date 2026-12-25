#!/usr/bin/env bash
# Interactive bootstrap on the target server, no secrets passed as arguments.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
php_cli="${PHP_BIN:-php}"
"$php_cli" -r 'exit(PHP_VERSION_ID>=80300 && extension_loaded("pdo_mysql") && extension_loaded("sodium") && defined("PASSWORD_ARGON2ID") ? 0 : 1);' || { echo "PHP 8.3+, PDO MySQL, sodium and Argon2id required"; exit 1; }
"${COMPOSER_BIN:-composer}" install --no-dev --no-plugins --no-scripts --prefer-dist --no-interaction --optimize-autoloader
private=$("$php_cli" -r 'require "app/iluma.php";echo ilumaPrivate();')
mkdir -p "$private/storage" "$private/storage/media"
[[ ! -L "$private" && ! -L "$private/storage" ]]
if [[ ! -e "$private/runtime.json" && ! -e "$private/pending.json" ]]; then
    read -rp 'MySQL host [localhost] ' host
    read -rp 'MySQL port [3306] ' port
    read -rp 'Empty database name ' database
    read -rp 'Database user ' username
    read -rsp 'Database password ' password
    printf '\n'
    [[ "${host:-localhost}" =~ ^[a-zA-Z0-9._-]+$ && "${port:-3306}" =~ ^[0-9]+$ && "$database" =~ ^[a-zA-Z0-9_]+$ && -n "$username" ]]
    export ENAK_DSN="mysql:host=${host:-localhost};port=${port:-3306};dbname=$database;charset=utf8mb4"
    export ENAK_USER="$username" ENAK_PASSWORD="$password"
    unset password
    "$php_cli" -r '
        require "app/iluma.php";
        $config=["ENAK_DSN"=>getenv("ENAK_DSN"),"ENAK_USER"=>getenv("ENAK_USER"),
            "ENAK_PASSWORD"=>getenv("ENAK_PASSWORD"),"ENAK_KEY"=>bin2hex(random_bytes(32))];
        $db=new PDO($config["ENAK_DSN"],$config["ENAK_USER"],$config["ENAK_PASSWORD"]);
        if($db->query("SHOW TABLES")->fetch()){fwrite(STDERR,"Use an empty database.\n");exit(1);}
        $path=ilumaPrivate()."/pending.json";
        $file=fopen($path,"xb");
        if(!$file)exit(1);
        $bytes=json_encode($config,JSON_THROW_ON_ERROR);
        if(fwrite($file,$bytes)!==strlen($bytes))exit(1);
        fclose($file);
    '
    unset ENAK_USER ENAK_PASSWORD ENAK_DSN
fi
iluma_cli(){
    "$php_cli" -r 'require "app/iluma.php";if(!ilumaSettings(true))exit(1);array_shift($argv);require $argv[0];' -- "$@"
}
iluma_cli bin/install.php
if [[ "$(iluma_cli bin/owner-count.php)" == "0" ]]; then
    read -rp 'ILUMADMIN login ' owner
    read -rsp 'New owner password (16+ characters) ' owner_password
    printf '\n'
    printf '%s\n' "$owner_password" | iluma_cli bin/staff.php "$owner" owner
    unset owner_password
fi
[[ "$(iluma_cli bin/owner-count.php)" -gt 0 ]]
if [[ ! -e "$private/runtime.json" ]];then mv -n "$private/pending.json" "$private/runtime.json";fi
echo 'ILUMADMIN ready. Keep the authenticator and private settings outside Git.'
