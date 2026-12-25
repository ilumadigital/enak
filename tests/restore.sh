#!/usr/bin/env bash
# Run only against two disposable test schemas. Client configuration lives outside Git.
set -euo pipefail
: "${DB_SOURCE:?}" "${DB_EMPTY:?}" "${ENAK_STORAGE:?}" "${RESTORE_DSN:?}"
[[ "$ENAK_ENV" == local && "$DB_SOURCE" =~ ^[A-Za-z0-9_]+_test$ && "$DB_EMPTY" =~ ^[A-Za-z0-9_]+_test$ && "$DB_EMPTY" != "$DB_SOURCE" ]]
[[ "$RESTORE_DSN" == *"dbname=$DB_EMPTY;"* ]]
umask 077
snapshot=$(mktemp -d)
client="${DB_CLIENT:-mysql}"
dump="${DB_DUMP:-mysqldump}"
[[ "$("$client" -N -B "$DB_EMPTY" -e 'SHOW TABLES')" == '' ]]
"$dump" --single-transaction --skip-comments --order-by-primary "$DB_SOURCE" > "$snapshot/before.sql"
"$client" "$DB_EMPTY" < "$snapshot/before.sql"
mkdir "$snapshot/storage"
for folder in media books documents; do
  if [[ -d "$ENAK_STORAGE/$folder" ]]; then
    cp -R "$ENAK_STORAGE/$folder" "$snapshot/storage/"
    diff -r "$ENAK_STORAGE/$folder" "$snapshot/storage/$folder"
  fi
done
export ENAK_DSN="$RESTORE_DSN" ENAK_STORAGE="$snapshot/storage"
"${TEST_PHP:-php}" bin/install.php --fixtures
"$dump" --single-transaction --skip-comments --order-by-primary "$DB_EMPTY" > "$snapshot/after.sql"
cmp "$snapshot/before.sql" "$snapshot/after.sql"
"${TEST_PHP:-php}" bin/media.php
echo "Restore OK. Private test copies in $snapshot"
