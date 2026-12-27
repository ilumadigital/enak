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
    def read(self, *items):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)/'sample.xml'
            path.write_text('<rss xmlns:wp="http://wordpress.org/export/1.2/" '
                            'xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>'
                            + ''.join(items) + '</channel></rss>',encoding='utf-8')
            return extract([path])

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
