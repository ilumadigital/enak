"""Read the public legal pages of an ENAK WordPress export, entirely offline."""
import argparse
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import parse_qs, unquote, urlsplit
import xml.etree.ElementTree as ET

# Only complete, public policy pages. No user records, submissions or private metadata.
EL = ('oroi-xrisis', 'gdpr-γκππδ', 'πολιτική-απορρήτου', 'epistrofes', 'pliromes', 'politiki-paradosis')
EN = ('e-shop-terms-of-use', 'gdpr', 'privacy-policy', 'returns-cancellations-policy',
      'payment-methods', 'product-delivery-policy')
STORE = ('terms', 'payments', 'delivery', 'return-policy')
ALLOWED = {f'https://enak.gr/{path}/' for path in EL}
ALLOWED.update(f'https://enak.gr/{path}/?lang=en' for path in EN)
ALLOWED.update(f'https://shop.enak.gr/{path}/' for path in STORE)


def canonical(link):
    url = urlsplit(link.strip())
    if url.scheme not in ('http', 'https') or url.username or url.password or url.port:
        return None
    host = 'enak.gr' if url.hostname == 'www.enak.gr' else url.hostname
    path = unicodedata.normalize('NFC', unquote(url.path)).strip('/')
    query = parse_qs(url.query)
    if set(query) - {'lang'} or query.get('lang', ['el']) not in (['el'], ['en']):
        return None
    lang = '?lang=en' if query.get('lang') == ['en'] else ''
    key = f'https://{host}/{path}/{lang}'
    return key if key in ALLOWED else None


class VisibleText(HTMLParser):
    block = set('address article blockquote br div h1 h2 h3 h4 h5 h6 hr li p section tbody tr ul ol'.split())
    skip = set('script style form iframe noscript template button textarea select svg'.split())

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.ignored = []

    def handle_starttag(self, tag, attrs):
        if tag in self.skip:
            self.ignored.append(tag)
        elif not self.ignored:
            if tag in self.block:
                self.parts.append('\n')
            if tag in ('td','th'):
                self.parts.append(' ')

    def handle_endtag(self, tag):
        if self.ignored:
            if self.ignored[-1] == tag:
                self.ignored.pop()
        elif tag in self.block:
            self.parts.append('\n')

    def handle_data(self, data):
        if not self.ignored:
            self.parts.append(data)

    def result(self):
        self.close()
        if self.ignored:
            raise ValueError('Unclosed embedded content. Review the original entry.')
        text = ''.join(self.parts)
        # Discard known layout shortcodes, never expand a dynamic shortcode.
        text = re.sub(r'\[/?(?:vc_[a-z0-9_]+|et_pb_[a-z0-9_]+|fusion_[a-z0-9_]+|caption)\b[^\]]*\]', '\n', text, flags=re.I)
        if re.search(r'\[/?(?:gravityform|contact-form|wpforms|elementor|woocommerce|wp_)[^\]]*\]',text,re.I):
            raise ValueError('A page needs manual extraction of embedded content.')
        return '\n\n'.join(line.strip() for line in text.splitlines() if line.strip())


def extract(files):
    result = {}
    for filename in files:
        raw = Path(filename).read_bytes()
        if b'\0' in raw or re.search(br'<!\s*(DOCTYPE|ENTITY)\b', raw, re.I):
            raise ValueError('Expected a UTF-8 WordPress export without a DTD.')
        for item in ET.fromstring(raw).findall('./channel/item'):
            def field(name):
                return item.findtext('{*}'+name, default='').strip()
            if field('post_type') != 'page' or field('status') != 'publish' or field('post_password'):
                continue
            key = canonical(field('link'))
            if not key:
                continue
            parser = VisibleText()
            parser.feed(item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded',default=''))
            text = parser.result()
            if not text:
                raise ValueError('No readable body for ' + key)
            if result.get(key,text) != text:
                raise ValueError('Conflicting versions of ' + key)
            result[key] = text
    if not result:
        raise ValueError('No public ENAK policy pages matched.')
    return result


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('files', nargs='+')
    options = args.parse_args()
    pages = extract(options.files)
    print(f'{len(pages)} of {len(ALLOWED)} source URLs found.', file=sys.stderr)
    for missing in sorted(ALLOWED - set(pages)):
        print('Missing',missing,file=sys.stderr)
    print(json.dumps(pages,ensure_ascii=False,indent=2,sort_keys=True))
