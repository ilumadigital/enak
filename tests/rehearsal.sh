#!/usr/bin/env bash
# Requires an empty disposable *_test DB and an isolated storage directory.
set -euo pipefail
: "${ENAK_DSN:?}" "${ENAK_STORAGE:?}" "${ENAK_KEY:?}"
[[ "$ENAK_ENV" = local && "$ENAK_DSN" =~ dbname=[a-zA-Z0-9_]+_test($|\;) ]]
export TEST_PHP="${TEST_PHP:-$(command -v php)}"
bash tests/shared-host.sh
for file in app/*.php bin/*.php public/*.php tests/*.php; do "$TEST_PHP" -l "$file" >/dev/null; done
"$TEST_PHP" bin/install.php --fixtures
bash tests/wordpress.sh
"$TEST_PHP" bin/media.php
"$TEST_PHP" tests/fixture.php
"$TEST_PHP" bin/import.php books "$ENAK_STORAGE/test-books.csv"
"$TEST_PHP" bin/import.php books "$ENAK_STORAGE/test-books.csv" --apply
export TEST_PASS="$(openssl rand -hex 21)"
for login in preview editor; do
  role=editor
  if [[ "$login" == preview ]];then role=owner;fi
  uri=$(printf '%s\n' "$TEST_PASS" | "$TEST_PHP" bin/staff.php "$login" "$role" 2>&1)
  export "OTP_$login=$(printf '%s' "$uri"|sed -n 's/.*secret=\([A-Z2-7]*\).*/\1/p')"
done
"$TEST_PHP" -S 127.0.0.1:8082 -t public public/index.php >/dev/null 2>&1 &
webpid=$!
trap 'kill "$webpid" 2>/dev/null || true' EXIT
sleep .5
python -u tests/browser.py
"$TEST_PHP" bin/install.php --fixtures
"$TEST_PHP" tests/commerce.php
"$TEST_PHP" tests/race.php
"$TEST_PHP" tests/catalogue.php
"$TEST_PHP" tests/gateway.php
