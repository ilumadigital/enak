#!/usr/bin/env bash
# Build an immutable candidate in a fresh private directory. No deployment.
set -euo pipefail
umask 077
cd "$(git rev-parse --show-toplevel)"
revision=$(git rev-parse --verify "${1:?commit required}^{commit}")
destination=${2:?new absolute private directory required}
[[ "$destination" = /* && ! -e "$destination" ]]
mkdir -m 700 "$destination"
git archive "$revision" -- app bin public migrations composer.json composer.lock docs/media.csv | tar -xf - -C "$destination"
cd "$destination"
"${COMPOSER_BIN:-composer}" install --no-dev --no-plugins --no-scripts --prefer-dist --no-interaction --optimize-autoloader
"${COMPOSER_BIN:-composer}" check-platform-reqs --no-dev
test -f vendor/autoload.php
test ! -e .env
test ! -e public/vendor
test ! -e public/storage
test ! -e tests
printf '%s\n' "$revision" > REVISION
find app bin public migrations docs vendor composer.json composer.lock REVISION -type f -print0 |
    LC_ALL=C sort -z | xargs -0 sha256sum > MANIFEST.sha256
sha256sum --quiet -c MANIFEST.sha256
echo "Verified candidate $revision"
