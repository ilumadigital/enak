#!/usr/bin/env bash
# Local signing smoke test. Never touches an issuer or any real deployment.
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")/.."
trial=$(mktemp -d)
trap 'rm -rf -- "$trial"' EXIT
case "$(cd "$trial" && pwd -P)/" in
  */public_html/*) echo 'Use a private TMPDIR outside public_html.' >&2; exit 1 ;;
esac
mkdir -p "$trial"/{public_html/{ilumadmin,myenak},.enak-iluma}
cp ilumadmin/{core,views,screens,wallet}.php "$trial/public_html/ilumadmin/"
cp -R ilumadmin/vendor "$trial/public_html/ilumadmin/"
cp myenak/icon*.png "$trial/public_html/myenak/"
cd "$trial"
openssl req -new -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Local test pass' -keyout test.key -out test.crt >/dev/null 2>&1
openssl pkcs12 -export -out .enak-iluma/wallet.p12 -inkey test.key -in test.crt -passout pass: >/dev/null 2>&1
"${ENAK_PHP:-php}" -d display_errors=off -d log_errors=off <<'PHP'
<?php
const IA_STUDENT=true;
require 'public_html/ilumadmin/vendor/autoload.php';
require 'public_html/ilumadmin/core.php';
require 'public_html/ilumadmin/views.php';
require 'public_html/ilumadmin/wallet.php';
$cfg=['team'=>'SYNTHETIC0','pass_type'=>'pass.invalid.example','password'=>'','issuer'=>'123400','class'=>'test','origin'=>'https://example.invalid'];
$a=['issued'=>'2025-01-01','expires'=>'2028-04-15','serial'=>'private-not-exported','title'=>'Δοκιμή'];
file_put_contents('.enak-iluma/wallet-google.json',json_encode(['private_key'=>file_get_contents('test.key'),'client_email'=>'test@example.invalid']));
file_put_contents('pass.pkpass',appleCard($cfg,$a,'test','2028-04-15T12:00:00+03:00'));
$url=googleCard($cfg,$a,'test','2028-04-15T12:00:00+03:00');
$claims=Firebase\JWT\JWT::decode(basename($url),new Firebase\JWT\Key(openssl_pkey_get_public(file_get_contents('test.crt')),'RS256'));
if ($claims->payload->genericObjects[0]->id!=='123400.enak_test' || str_contains(json_encode($claims),'private-not-exported')) exit(2);
echo "Local test Google JWT signature and payload OK\n";
PHP
unzip -qq pass.pkpass
test -s icon.png && test -s icon@2x.png && test -s icon@3x.png
! grep -q 'private-not-exported' pass.json
openssl smime -verify -inform DER -binary -in signature -content manifest.json -CAfile test.crt -out /dev/null
echo 'Apple archive signature and structure OK'
