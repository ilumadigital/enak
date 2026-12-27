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
BOOKS = {'https://enak.gr/enak-books/', 'https://enak.gr/enak-books/?lang=en'}
ALLOWED = BOOKS | {f'https://enak.gr/{path}/' for path in EL}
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


def public_items(filename):
    """Only repair illegal NULs inside discarded, serialized plugin metadata."""
    raw = Path(filename).read_bytes()
    if re.search(br'<!\s*(DOCTYPE|ENTITY)\b', raw, re.I):
        raise ValueError('Expected WordPress XML without a DTD.')
    if b'\0' in raw:
        raw = re.sub(br'<wp:meta_value>\s*<!\[CDATA\[(.*?)\]\]>\s*</wp:meta_value>',
                     b'<wp:meta_value/>', raw, flags=re.S)
        if b'\0' in raw:
            raise ValueError('NUL outside metadata. Verify the source XML.')
    for item in ET.fromstring(raw).findall('./channel/item'):
        def field(name):
            return item.findtext('{*}' + name, default='').strip()
        if field('post_type') == 'page' and field('status') == 'publish' and not field('post_password'):
            yield field('link'), item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded',default='')


class VisibleText(HTMLParser):
    """Parse typography into inert runs. Do not copy HTML, classes, attributes or scripts."""
    blocks = set('address article blockquote br div h1 h2 h3 h4 h5 h6 hr li p section tbody tr ul ol summary'.split())
    skip = set('script style form iframe noscript template button textarea select svg'.split())

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows, self.parts, self.ignored, self.lists = [], [], [], []
        self.kind, self.link, self.bold = 'p', '', 0

    def flush(self):
        parts, kind = self.parts, self.kind
        self.parts, self.kind = [], 'p'
        if not parts:
            return
        parts[0]['text'] = parts[0]['text'].lstrip()
        parts[-1]['text'] = parts[-1]['text'].rstrip()
        parts = [p for p in parts if p['text']]
        value = ''.join(p['text'] for p in parts)
        if not value.strip():
            return
        if re.search(r'\[/?(?:gravityform|contact-form|wpforms|elementor|woocommerce|wp_\w+|vc_\w+|divider)\b',value,re.I):
            raise ValueError('Review unresolved WordPress content.')
        if (self.rows and kind == 'p' and len(value) < 225
                and all(part.get('strong') or not part['text'].strip() for part in parts)):
            kind = 'heading'
        if not self.rows and kind in ('heading','p') and len(value)<250 and (
                kind == 'heading' or all(p.get('strong') for p in parts)):
            kind = 'title'
        self.rows.append({'kind':kind, 'runs':parts})

    def handle_starttag(self, tag, attrs):
        if tag in self.skip:
            self.ignored.append(tag)
        if self.ignored:
            return
        if tag in self.blocks:
            self.flush()
        if tag in ('h1','h2','h3','h4','h5','h6','summary'):
            self.kind = 'heading'
        elif tag in ('strong','b'):
            self.bold += 1
        elif tag == 'a':
            href = dict(attrs).get('href') or ''
            if re.match(r'^(https?://|tel:\+?[0-9]|mailto:)',href,re.I):
                self.link = href
        elif tag in ('ol','ul'):
            self.lists.append(int(dict(attrs).get('start','1')) if tag=='ol' else None)
        elif tag == 'li' and self.lists:
            number = self.lists[-1]
            if number is not None:
                self.lists[-1] += 1
            self.kind = 'bullet' if number is None else str(number)
        elif tag in ('td','th'):
            self.handle_data(' ')

    def handle_endtag(self, tag):
        if self.ignored:
            if self.ignored[-1] == tag:
                self.ignored.pop()
            return
        if tag in self.blocks:
            self.flush()
        if tag in ('strong','b'):
            self.bold = max(0,self.bold - 1)
        elif tag == 'a':
            self.link = ''
        elif tag in ('ol','ul') and self.lists:
            self.lists.pop()

    def handle_data(self, data):
        if self.ignored:
            return
        for index, line in enumerate(re.split(r'\r?\n[ \t]*\r?\n', data)):
            if index:
                self.flush()
            if line and (line.strip() or self.parts):
                part = {'text':line}
                if self.bold:
                    part['strong'] = True
                if self.link:
                    part['href'] = self.link
                self.parts.append(part)

    def result(self):
        self.close()
        self.flush()
        if self.ignored or self.lists:
            raise ValueError('Unclosed embedded content. Review the original entry.')
        return self.rows


def policy_body(key, markup):
    if key in BOOKS:
        # A book page also contains checkout instructions and internal inline assets.
        # Only the standalone terms disclosure is a policy.
        found = re.findall(r'<details\b[^>]*\bid=["\']terms["\'][^>]*>(.*?)</details\s*>',
                           markup, flags=re.I|re.S)
        if len(found) != 1 or re.search(r'<details\b', found[0], re.I):
            raise ValueError('Expected one complete ENAK Books terms panel.')
        markup = found[0]
    # The privacy page's WPBakery banner repeats its heading in the body.
    columns = re.findall(r'\[vc_column_text\b[^\]]*\](.*?)\[/vc_column_text\]',markup,re.S|re.I)
    if columns:
        rest = re.sub(r'\[vc_column_text\b[^\]]*\].*?\[/vc_column_text\]','',markup,flags=re.S|re.I)
        if re.sub(r'\[/?(?:vc_\w+|divider)\b[^\]]*\]','',rest,flags=re.I).strip():
            raise ValueError('Additional text outside the policy. Review before importing.')
        markup = '\n\n'.join(columns)
    return re.sub(r'\[/?(?:vc_row|vc_column|divider|caption)\b[^\]]*\]', '\n', markup, flags=re.I)


def extract(files, structured=False):
    result = {}
    for filename in files:
        for link, markup in public_items(filename):
            key = canonical(link)
            if not key:
                continue
            parser = VisibleText()
            parser.feed(policy_body(key, markup))
            blocks = parser.result()
            if not blocks:
                raise ValueError('No readable body for ' + key)
            if result.get(key,blocks) != blocks:
                raise ValueError('Conflicting versions of ' + key)
            result[key] = blocks
    if not result:
        raise ValueError('No public ENAK policy pages matched.')
    if structured:
        return result
    return {k:'\n\n'.join(''.join(p['text'] for p in b['runs']) for b in rows)
            for k,rows in result.items()}


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('files', nargs='+')
    options = args.parse_args()
    pages = extract(options.files, structured=True)
    print(f'{len(pages)} of {len(ALLOWED)} source URLs found.', file=sys.stderr)
    for missing in sorted(ALLOWED - set(pages)):
        print('Missing',missing,file=sys.stderr)
    print(json.dumps(pages,ensure_ascii=False,indent=2,sort_keys=True))
