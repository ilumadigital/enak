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
    buyer=p
    student=buy(p,'beach-lifeguard','340 €')
    for w in [320,390,768,1440,1920]:
        p.set_viewport_size({'width':w,'height':844})
        snap('payment')
    p.set_input_files('[name=sample]','public/sample.txt')
    p.click('form .btn')
    assert 'Παραλαβή δείγματος' in p.inner_text('main')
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
    p.get_by_text('Έγκριση δοκιμαστικού φακέλου').first.click()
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
    p.goto(base+'/ilumadmin/?tab=students&q='+student.split('ref=')[1][:12])
    p.locator('article summary').click()
    p.select_option('[name=destination]','2-1')
    p.check('[name=confirm]')
    p.get_by_text('Επιβεβαίωση μεταφοράς').click()
    assert '18.01.2027' in p.inner_text('article')
    buyer.goto(student)
    assert '18.01.2027' in buyer.inner_text('main') and '11.01.2027' in buyer.inner_text('.panel')
    assert '20270118T080000Z' in buyer.request.get(student+'&calendar=1').text()
    print('ILUMADMIN price/schedule/snapshot and reassigned calendar OK')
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
    student_page=b.new_page()
    student_page.goto(base+'/enak-books/')
    student_page.click('a[href*="?book=SET01"]')
    student_page.fill('[name=name]','TEST')
    student_page.fill('[name=email]','test@example.test')
    student_page.click('form .btn')
    student_page.check('[name=terms]')
    student_page.click('form .btn')
    student_page.click('[value=paid]')
    download=student_page.url+'&download=1'
    assert student_page.request.get(download).body().startswith(b'%PDF')
    assert b.new_page().request.get(download).status==403
    for action,expected in [('revoke',403),('reissue',200)]:
        p.goto(base+'/ilumadmin/?tab=orders')
        p.locator('form:has([name=mode]) [name=confirm]').check()
        p.click(f'[value={action}]')
        assert student_page.request.get(download).status==expected
    print('Private book / revocation / reissue OK')
    p.goto(base+'/en/business/')
    p.fill('[name=email]','team@example.test')
    p.fill('[name=place]','Test')
    p.fill('[name=dates]','2027')
    p.fill('textarea','training')
    p.click('form .btn')
    p.goto(base+'/ilumadmin/?tab=requests')
    p.fill('[name=detail]','Team training')
    p.fill('[name=cents]','45600')
    p.fill('[name=expires]','2029-01-01T10:00')
    p.click('article .btn')
    quote=p.locator('article .line').first.get_attribute('href')
    guest=b.new_page()
    guest.goto(base+quote)
    guest.fill('[name=name]','TEST')
    guest.fill('[name=email]','team@example.test')
    guest.click('form .btn')
    guest.check('[name=terms]')
    guest.click('form .btn')
    guest.click('[value=paid]')
    p.goto(base+'/ilumadmin/?tab=requests')
    assert 'paid' in p.inner_text('article')
    assert guest.goto(base+quote).status==422
    print('Quote OK')
    p.goto(base+'/ilumadmin/?tab=mail')
    assert 'Payment confirmed' in p.inner_text('main')
    p.goto(base+'/ilumadmin/?tab=content&page=team')
    p.select_option('[name=portrait4]','a-63.jpg')
    p.click('[value=publish]')
    p.goto(base+'/team/')
    assert p.locator('article').nth(4).locator('img').get_attribute('src')=='/media/a-63.jpg'
    print('Mailbox / portrait binding OK')
    import csv,urllib.parse
    seen=0
    for entry in csv.DictReader(open('docs/urls.csv')):
        if entry['HTTP_plan'] not in ['200','301'] or '#' in entry['source']:continue
        route=entry['source'].replace('https://enak.gr','')
        r=p.request.get(base+urllib.parse.quote(route,safe='/?='),max_redirects=0)
        assert r.status==int(entry['HTTP_plan']),(entry['source'],r.status)
        if r.status==301:assert r.headers['location']==entry['target'],(entry['source'],r.headers['location'])
        assert p.request.get(base+entry['target'],max_redirects=0).status==200
        seen+=1
    print('URL mapping OK',seen)
    for prefix in ['/','/en/']:
        p.goto(base+prefix)
        links=set(p.locator('a[href^="/"]').evaluate_all("els=>els.map(e=>e.getAttribute('href'))"))
        for href in links:
            assert p.request.get(base+href).status==200,href
    print('Homepage link check OK')
    old=base+urllib.parse.quote('/παράδειγμα/')
    article=base+'/stories/sample/'
    assert guest.request.get(old,max_redirects=0).status==404
    assert guest.request.get(article+'?preview=1').status==404
    assert '/stories/sample/' not in guest.request.get(base+'/sitemap.xml').text()
    p.goto(base+'/ilumadmin/?tab=content&page=stories/sample&locale=el')
    assert 'Δοκιμή.' in p.input_value('[name=article]')
    p.click('[value=publish]')
    r=guest.request.get(old,max_redirects=0)
    assert r.status==301 and r.headers['location']=='/stories/sample/'
    assert guest.request.get(base+'/en/stories/sample/').status==404
    assert guest.request.get(base+'/sitemap.xml').text().count('/stories/sample/')==1
    assert p.goto(article).status==200
    assert p.inner_text('.article-text h2')=='Κεφάλαιο'
    assert p.locator('.locale').get_attribute('href')=='/en/stories/'
    for w in [320,390,768,1440,1920]:
        p.set_viewport_size(dict(width=w,height=850))
        snap('article')
    print('Draft isolation / publication / legacy 301 / sitemap / article layouts OK')
    p.goto(base+'/ilumadmin/?tab=articles&locale=en')
    p.fill('[name=title]','Training log')
    p.fill('[name=slug]','training-log')
    p.click('form .btn')
    assert guest.request.get(base+'/en/stories/training-log/').status==404
    p.fill('[name=article]','## First session\n\nPractice report')
    p.fill('[name=meta]','New meta description')
    p.fill('[name=cta]','Join today')
    p.select_option('[name=destination]','courses')
    p.fill('[name=question]','Next dates?')
    p.fill('[name=answer]','Ask the office.')
    p.click('[value=publish]')
    guest.goto(base+'/en/stories/training-log/')
    assert guest.locator('.editorial a.btn').get_attribute('href')=='/en/courses/'
    assert guest.locator('meta[name=description]').get_attribute('content')=='New meta description'
    assert 'Next dates?' in guest.inner_text('main')
    assert guest.request.get(base+'/stories/training-log/').status==404
    for tab in ['content','media','articles','rates','schedule','requests','students','orders','mail','history','today']:
        assert p.goto(base+'/ilumadmin/?tab='+tab).status==200
        for w in [320,390,768,1440,1920]:
            p.set_viewport_size(dict(width=w,height=880))
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(tab,w)
    print('Native articles, CTA, FAQ, metadata, 11 ILUMADMIN tabs at 5 widths OK')
    paths=re.findall(r'<loc>https://enak.gr([^<]+)</loc>',guest.request.get(base+'/sitemap.xml').text())
    for path in paths:
        assert guest.goto(base+path).status==200,path
        assert guest.locator('main h1').count()==1,path
        for w in [320,1440]:
            guest.set_viewport_size(dict(width=w,height=880))
            assert guest.evaluate('document.documentElement.scrollWidth <= innerWidth'),(path,w)
    print('EL/EN public pages and articles at 320 and 1440 OK',len(paths))
