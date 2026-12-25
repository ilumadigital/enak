"""Loopback rehearsal with a root-level Git checkout on Apache."""
import os,ssl,re,urllib.parse
from http.client import HTTPSConnection
ctx=ssl.create_default_context(cafile=os.environ['STAGE_CERT'])
def get(path,status=200,method='GET',host='enak.iluma.gr'):
    c=HTTPSConnection('127.0.0.1',8443,context=ctx,timeout=8)
    c.request(method,path,headers={'Host':host})
    r=c.getresponse()
    data=r.read()
    assert r.status==status,(path,r.status,data[:140])
    c.close()
    return data
for path in ('/.env','/.git/config','/app/core.php','/bin/install.php','/public/index.php',
             '/tests/browser.py','/composer.lock','/docs/media.csv','/migrations/001.sql','/vendor/autoload.php'):
    get(path,403)
get('/missing/',404)
get('/ilumadmin',308)
get('/en',308)
get('/payment/notify/',404,'POST')
get('/contact/',405,'POST')
get('/',503,host='other.example.test')
assert b'ILUMADMIN' in get('/ilumadmin/')
assert b'Google Sans' in get('/site.css')
assert b'document' in get('/site.js')
assert get('/fonts/google-sans-greek-wght-normal.woff2').startswith(b'wOF2')
routes=re.findall(r'<loc>https://enak.gr([^<]+)</loc>',get('/sitemap.xml').decode())
assert len(routes)>=56 and len(routes)==len(set(routes))
for path in routes:
    html=get(path).decode()
    assert '<h1>' in html and '<main id="main">' in html and 'ENAK · 500' not in html,path
    assert ('<html lang="en">' in html)==path.startswith('/en/'),path
print(len(routes),'pages + assets, ILUMADMIN, not found and private file protections OK')
if os.getenv('TEST_OTP'):
    import base64,hashlib,hmac,struct,time
    def request(path,data=None,expected=200):
        global cookie
        c=HTTPSConnection('127.0.0.1',8443,context=ctx,timeout=8)
        headers={'Host':'enak.iluma.gr','Content-Type':'application/x-www-form-urlencoded','Cookie':cookie}
        c.request('POST' if data else 'GET',path,urllib.parse.urlencode(data) if data else None,headers)
        r=c.getresponse()
        text=r.read().decode()
        if r.getheader('Set-Cookie'):cookie=r.getheader('Set-Cookie').split(';')[0]
        c.close()
        assert r.status==expected,(path,r.status)
        return text
    cookie=''
    login=request('/ilumadmin/')
    csrf=lambda html:re.search('name="csrf" value="([^"]+)"',html)[1]
    secret=os.environ['TEST_OTP']
    digest=hmac.digest(base64.b32decode(secret+'='*((-len(secret))%8)),struct.pack('>Q',int(time.time())//30),hashlib.sha1)
    otp=(struct.unpack_from('>I',digest,digest[-1]&15)[0]&0x7fffffff)%1000000
    request('/ilumadmin/',dict(action='login',csrf=csrf(login),login='operator',password=os.environ['TEST_PASS'],code=f'{otp:06}'),303)
    dashboard=request('/ilumadmin/')
    assert 'Σήμερα' in dashboard
    for tab in set(re.findall('href="\\?tab=([a-z]+)',dashboard)):
        assert 'Έξοδος' in request('/ilumadmin/?tab='+tab)
    route='/ilumadmin/?tab=content&page=team&locale=en'
    request(route,dict(action='content',csrf=csrf(dashboard),page='team',locale='en',rev=0,mode='publish',title='Team test',summary='Version A'),303)
    assert b'Version A' in get('/en/team/') and b'Version A' not in get('/team/')
    assert b'Version A' not in get('/ilumadmin/?tab=content&page=team&locale=en')
    print('MFA, navigation, CMS publication and unauthenticated isolation OK')
else:
    assert 'δεν έχει ενεργοποιηθεί' in get('/ilumadmin/').decode()
    get('/ilumadmin/',405,'POST')
