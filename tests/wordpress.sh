#!/usr/bin/env bash
set -euo pipefail
[[ "$ENAK_ENV" = local && "$ENAK_DSN" =~ dbname=[a-zA-Z0-9_]+_test($|\;) ]]
d=$(mktemp -d)
cat > "$d/sample.xml" <<'XML'
<rss xmlns:wp="http://wordpress.org/export/1.2/" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><item><wp:post_id>112</wp:post_id><title>Συνθετικό άρθρο</title><link>https://enak.gr/παράδειγμα/</link>
<wp:post_type>post</wp:post_type><wp:status>publish</wp:status><wp:post_password/>
<content:encoded><![CDATA[<h2>Κεφάλαιο</h2><p>Δοκιμή.</p><script>dropThis()</script>]]></content:encoded></item></channel></rss>
XML
printf 'post_id,locale,slug\n112,el,sample\n' > "$d/map.csv"
import_article() { "$TEST_PHP" bin/wordpress.php "$d/sample.xml" "$d/map.csv" "$@"; }
import_article | grep -q '"drafts":1'
import_article --apply | grep -q '"drafts":1'
import_article --apply | grep -q '"unchanged":1'
"$TEST_PHP" -r 'require "app/core.php";require "app/archive.php";
    check(!archivePages("el") && !archivePages("en"));
    check(isset(archivePages("el",true)["stories/sample"]));
    check(!str_contains(sql("SELECT body FROM versions WHERE slug=?",["stories/sample"])->fetchColumn(),"dropThis"));
    check(!archivedTarget("/παράδειγμα/","el"));'
sed -i 's/Δοκιμή/Αλλαγή/' "$d/sample.xml"
result=0
import_article --apply > "$d/log" || result=$?
[[ $result == 2 ]]
grep -q '"conflicts":1' "$d/log"
echo 'WXR preview, draft visibility, resumability and source conflicts OK'
