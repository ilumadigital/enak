from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from tools.legal_wxr import canonical, extract


def page(url, body, status='publish', password='', kind='page'):
    return (f'<item><link>{url}</link><wp:status>{status}</wp:status><wp:post_password>{password}</wp:post_password>'
            f'<wp:post_type>{kind}</wp:post_type><content:encoded><![CDATA[{body}]]></content:encoded></item>')


class ImportTest(unittest.TestCase):
    def read(self, *items, structured=False):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)/'sample.xml'
            path.write_text('<rss xmlns:wp="http://wordpress.org/export/1.2/" '
                            'xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>'
                            + ''.join(items) + '</channel></rss>',encoding='utf-8')
            return extract([path], structured=structured)

    def test_metadata_and_multiline_body(self):
        url = 'https://enak.gr/gdpr-γκππδ/'
        metadata = '<wp:meta_value><![CDATA[private\x00metadata]]></wp:meta_value>'
        body = '[vc_row][vc_column_text]<h2>Α</h2>Β\nΓ\nΔ\n\nΕ[/vc_column_text][/vc_row]'
        document = page(url, body).replace('</item>',metadata + '</item>')
        self.assertEqual(self.read(document)[url], 'Α\n\nΒ\nΓ\nΔ\n\nΕ')
        with self.assertRaises(ValueError):
            self.read(page(url,'Α\0Β'))
        with self.assertRaises(ValueError):
            self.read(page(url,'[vc_raw_html]encoded[/vc_raw_html]'))

    def test_only_book_terms_and_safe_links(self):
        for suffix in ('','?lang=en'):
            url = 'https://enak.gr/enak-books/' + suffix
            body = ('<p>Outside</p><details class="ebc-legal" id="terms"><summary>Title</summary>'
                    '<h3>Topic</h3><p><strong>A</strong> <a href="mailto:info@enak.gr">B</a></p>'
                    '<ol start="4"><li>Four</li><li>Five</li></ol><ul><li>Six</li></ul>'
                    '<a href="javascript:alert(1)">End</a><script>hidden</script></details>Outside')
            rows = self.read(page(url,body),structured=True)[url]
            self.assertEqual([r['kind'] for r in rows],['title','heading','p','4','5','bullet','p'])
            self.assertEqual(rows[2]['runs'][0],{'strong':True, 'text':'A'})
            self.assertEqual(rows[2]['runs'][-1],{'href':'mailto:info@enak.gr', 'text':'B'})
            self.assertEqual(rows[-1]['runs'],[{'text':'End'}])
            for value in (body + body,'<p>Wrong panel</p>'):
                with self.assertRaises(ValueError):
                    self.read(page(url,value))

    def test_scope_and_text(self):
        url = 'https://enak.gr/oroi-xrisis/'
        shop = 'https://shop.enak.gr/terms/'
        sample = ('[vc_row]<p>Δοκιμή <b>1</b> &amp; 2.</p><form>skip</form><!-- hidden -->'
                  '<script>skip()</script><p>Δεύτερη παράγραφος.</p>[/vc_row]')
        result = self.read(page(url,sample),page(shop,'Store.'),page(url,'skip',password='private'),
                           page(url,'skip',kind='post'),page(url,'skip',status='draft'),
                           page('https://enak.gr/registration/','skip'),page('https://test.invalid/terms/','skip'))
        self.assertEqual(result,{url:'Δοκιμή 1 & 2.\n\nΔεύτερη παράγραφος.',shop:'Store.'})
        self.assertEqual(canonical('https://www.enak.gr/gdpr/?lang=en'),'https://enak.gr/gdpr/?lang=en')
        self.assertIsNone(canonical('https://enak.gr/gdpr/'))

    def test_reject_empty_and_conflicts(self):
        url = 'https://enak.gr/epistrofes/'
        for items in [(page(url,'<script>hidden</script>'),),(page(url,'Α'),page(url,'Β'))]:
            with self.assertRaises(ValueError):
                self.read(*items)


if __name__ == '__main__':
    unittest.main()
