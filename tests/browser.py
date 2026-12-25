"""Use with an isolated, freshly seeded test database."""
import base64, hashlib, hmac, os, re, time, struct
from pathlib import Path
from playwright.sync_api import sync_playwright
base = "http://127.0.0.1:8082"
root = Path("test-results")
root.mkdir(exist_ok=True)
def login(p, name):
    p.goto(base+'/ilumadmin/')
    p.fill('[name=login]',name)
    p.fill('[name=password]',os.environ['TEST_PASS'])
    secret=os.environ['OTP_'+name]
    key=base64.b32decode(secret+'='*((-len(secret))%8))
    data=hmac.digest(key,struct.pack('>Q',int(time.time())//30),hashlib.sha1)
    otp=(struct.unpack_from('>I',data,data[-1]&15)[0]&0x7fffffff)%1000000
    p.fill('[name=code]',f'{otp:06}')
    p.click('form .btn')
    assert 'Σήμερα' in p.inner_text('body'),p.inner_text('body')[:110]
def snap(name):
    p.evaluate('document.fonts.ready')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), (w,name)
    p.screenshot(path=root/f'{name}-{w}.jpg',quality=84)
def buy(p,course,amount,lang=''):
    p.goto(base+lang+'/'+course+'/')
    p.click('.date a.btn >> nth=0')
    if course=='pool-lifeguard':p.check('[name=discount]')
    if course=='first-aid':p.select_option('[name=option]','dual')
    p.fill('[name=name]','TEST')
    p.fill('[name=email]','test@example.test')
    p.click('form .btn')
    assert amount in p.inner_text('.panel'),p.inner_text('.panel')[:300]
    p.check('[name=terms]')
    p.click('form .btn')
    p.click('[value=paid]')
    assert ('επιβεβαιώθηκε' if not lang else 'Payment confirmed') in p.inner_text('main')
    return p.url
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--disable-webgl'])
    p=b.new_page(reduced_motion='reduce')
    p.set_default_timeout(4000)
    errors=[]
    p.on('response', lambda r: errors.append((r.status,r.url.split('?')[0])) if r.status>=400 else None)
    for w in [320,390,768,1440,1920]:
        p.set_viewport_size({'width':w,'height':844 if w<500 else 960})
        for slug in ['','beach-lifeguard','team','gallery','stories','e-class','schedule','checkout/?id=1','en/pool-lifeguard']:
            p.goto(base+'/'+(slug+'/' if slug and '?' not in slug else slug))
            snap(slug.split('/?')[0].replace('/','-') or 'home')
            if not slug:
                p.click('summary >> nth=0')
                snap('menu')
                p.keyboard.press('Escape')
                assert not p.locator('.nav').evaluate('el=>el.open')
                print(w,'LCP',p.evaluate('''() => new Promise(resolve => {new PerformanceObserver(list=>resolve(list.getEntries().at(-1).startTime)).observe({type:'largest-contentful-paint',buffered:true}); setTimeout(()=>resolve(null),500)})'''))
        print(w,'layouts OK',flush=True)
    p.goto(base+'/')
    p.evaluate("""() => {let e=document.createElement('p'); e.id='glyphs'; e.textContent='Ναυαγοσωστική Ά ΐ ΰ ϊ ϋ € 2027';document.body.append(e)}""")
    p.evaluate('document.fonts.ready')
    c=p.context.new_cdp_session(p)
    c.send('DOM.enable');c.send('CSS.enable')
    node=c.send('DOM.querySelector',{'nodeId':c.send('DOM.getDocument')['root']['nodeId'],'selector':'#glyphs'})['nodeId']
    print(c.send('CSS.getPlatformFontsForNode',{'nodeId':node}))
    student=buy(p,'beach-lifeguard','340 €')
    for w in [320,390,768,1440,1920]:
        p.set_viewport_size({'width':w,'height':844})
        snap('payment')
    buy(p,'pool-lifeguard','302 €','/en')
    buy(p,'first-aid','140 €')
    assert b.new_page().goto(student).status==403
    print('EL EN checkout + isolation OK')
    admin=b.new_page()
    admin.set_default_timeout(4500)
    login(admin,'preview')
    p=admin
    for w in [320,390,768,1440,1920]:
        p.set_viewport_size({'width':w,'height':844})
        snap('admin')
    p.goto(base+'/ilumadmin/?tab=students')
    assert p.locator('article').count()==3
    p.locator('article button').first.click()
    assert 'approved' in p.inner_text('main')
    p.goto(base+'/ilumadmin/?tab=schedule&q=beach')
    p.locator('article summary').first.click()
    p.locator('[name=tuition]').first.fill('34500')
    p.locator('[name=starts]').first.fill('2027-01-13T10:00')
    p.locator('article form .btn').first.click()
    assert 'q=beach' in p.url
    for dest in ['/','/beach-lifeguard/','/checkout/?id=1']:
        p.goto(base+dest)
        assert '345 €' in p.inner_text('main') and '13.01.2027' in p.inner_text('main')
    p.goto(base+'/ilumadmin/?tab=orders')
    assert '340 €' in p.inner_text('main')
    print('ILUMADMIN price/schedule/snapshot OK')
    p.goto(base+'/ilumadmin/?tab=content')
    p.fill('[name=summary]','Δοκιμή σελίδας')
    p.select_option('[name=photo]','pool.jpg')
    p.fill('[name=video]','zLHk1GcO2io')
    p.click('[value=publish]')
    p.goto(base+'/')
    assert 'Δοκιμή σελίδας' in p.inner_text('h1') and p.get_attribute('.poster','src').endswith('pool.jpg')
    assert p.get_attribute('.film','data-film')=='zLHk1GcO2io'
    p.goto(base+'/en/')
    assert 'Become a lifeguard' in p.inner_text('h1')
    login(beditor:=b.new_page(),'editor')
    assert beditor.goto(base+'/ilumadmin/?tab=orders').status==403
    assert beditor.goto(base+'/ilumadmin/?tab=students').status==403
    assert not errors,errors[:8]
    print('CMS language isolation / role permissions OK')
