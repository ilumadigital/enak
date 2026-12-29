// Run from the repository root with Playwright. No live requests, accounts or real applicants.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const source=require('../src/academy.json');
const pool=require('../src/pool-practice.json'), journal=require('../src/journal.json');
const read=p=>fs.readFileSync(p,'utf8');
for (const file of ['.htaccess','content.php','index.html','ilumadmin/academy.json','ilumadmin/academy.php','ilumadmin/content.php','ilumadmin/editor.php'])
  assert.equal(read(file),read('public/'+file),file);
assert.equal(read('ilumadmin/academy.json'),read('src/academy.json'));
assert.equal(pool.q.length,540);
assert.equal(pool.t.length,100);
assert.equal(Object.keys(pool.notes).length,13);
assert.equal(journal.flatMap(Object.values).length,90);
assert.equal(new Set(pool.t.flat()).size,540);
assert.equal(source.world.el.length,27);
const rules=read('.htaccess');
const records=read('routes.csv').trim().split('\n').slice(1);
for (const line of records) {
  const [,raw,destination]=line.match(/^"?(https:[^",]+)"?,([^,]+),/);
  const u=new URL(raw),slug=decodeURIComponent(u.pathname).replace(/^\/|\/$/g,'');
  if (u.hostname!=='enak.gr'||!slug||u.hash||!destination.startsWith('#/')) continue;
  const rule=slug==='first-aid'?'RewriteRule ^first-aid/?$ index.html [L]':
    'RewriteRule ^'+slug.replaceAll('.','\\.')+'/?$ "/'+destination+'" [R=301,L,NE,QSD]';
  assert(rules.includes(rule),slug);
}
assert(!/RewriteRule \^(?:myenak|ilumadmin|content\\\.php).*301/.test(rules));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    const p=await browser.newPage({locale:'el-GR',reducedMotion:'reduce'});
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    const cfg=structuredClone(source.calendar.el);
    cfg[3][1]='400';cfg[4][1]='60';cfg[5][1]='20';cfg[8][1]='-';
    cfg[10][1]='2027-01-12, 2027-01-19';
    cfg[9][1]='2026-03-15, 2027-02-01, 2027-02-01, 2027-01-19';
    const entry=(target,lang,v)=>({kind:'guide',target,lang,intro:JSON.stringify(v)});
    const entries=[entry('calendar','el',cfg),entry('home','en',[['Edited headline','Visible in English only']]),
      entry('career','el',[['<script>alert(1)</script>','Plain & safe']]),
      entry('projects','el',[['bad','shape']]),entry('calendar','en',cfg)];
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if (u.origin!=='https://enak.test'||r.request().method()!=='GET') {errors.push(u.href);return r.abort();}
      if (u.pathname==='/content.php'&&!u.search) return r.fulfill({json:{entries,media:[]}});
      if (['/','/first-aid/'].includes(u.pathname)) return r.fulfill({path:path.resolve('index.html'),contentType:'text/html'});
      return r.abort();
    });
    await p.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
    const go=async route=>p.evaluate(route=>{
      history.replaceState(null,'','/#/'+route); render();skipIntro();
    },route);
    const act=(key)=>p.locator('[data-act="'+key+'"]').first().click();
    const text=sel=>p.locator(sel).innerText();
    const capture=async (id,w)=>{
      if (!process.env.ACADEMY_IMAGES) return;
      await p.screenshot({path:path.join(process.env.ACADEMY_IMAGES,id+w+'.png')});
    };
    await p.goto('https://enak.test/first-aid/#workplace-first-aid');
    await p.waitForFunction(()=>window.enakReady);
    assert.equal(await p.evaluate(()=>page),'business');
    await go('en/');
    assert.match(await text('.academy-home'),/Edited headline/);
    await go('');
    assert.doesNotMatch(await text('.academy-home'),/Edited headline/);
    assert.equal(await p.locator('.academy-stats a').count(),4);
    await go('career');
    assert.match(await text('.chapters'),/<script>/);
    assert.equal(await p.locator('main script').count(),0);
    await go('projects');
    assert.equal(await p.locator('.project-list article').count(),9);
    await go('finder');
    await act('find:job');await act('find:job,beach');await act('find:job,beach,begin');
    assert(await p.locator('#finder a[href="#/swim"]').count());
    await act('find:job,beach');await act('find:job,beach,ready');
    assert(await p.locator('#finder a[href="#/beach"]').count());
    await go('pool');
    assert.equal(await p.locator('#slot option').count(),2);
    assert.match(await text('#booking .sum'),/460/);
    assert.deepEqual(await p.evaluate(()=>starts('pool')),['2027-01-19','2027-02-01']);
    await go('beach');await p.locator('.school-top .actions .btn').click();
    await p.waitForSelector('select[name=programme]');
    assert.equal(await p.locator('select[name=programme]').inputValue(),'beach');
    assert.equal(await p.evaluate(()=>basket.length),0);
    await go('costs');
    await p.selectOption('#programme','poolOnly');
    await p.check('#discounted');
    assert.match(await text('.plan-result .sum'),/380/);
    assert.match(await text('.plan-result'),/20%/);
    assert.equal(await p.evaluate(()=>instalments(38000,3).reduce((a,b)=>a+b)),38000);
    await p.selectOption('#programme','children');
    assert.doesNotMatch(await text('.plan-result'),/€|NaN/);
    await go('checklist/pool');
    await p.selectOption('#bracket','middle');
    await p.check('#task-0');
    await p.fill('#appointment','20.75');
    assert.match(await text('#checked-total'),/^1 \/ /);
    assert.match(await text('.plan-result'),/124,50/);
    await p.selectOption('#purpose','renew');
    assert.match(await text('#checked-total'),/^0 \/ /);
    await go('en/renewal/beach');
    await p.fill('#expires','2027-08-31');
    assert.match(await text('.plan-result'),/28 Feb 2027/);
    await go('books');
    await p.selectOption('#book-topic','5');
    await act('bookLang:en');await act('guideBook:5');
    assert.equal(await p.locator('#book-topic').inputValue(),'5');
    assert.match(await text('#book-5'),/Safety collection/);
    await go('world');assert.equal(await p.locator('main details a').count(),27);
    await go('evaluation');assert.equal(await p.locator('[name^=rating]').count(),10);
    await go('quote/raceCover');assert.equal(await p.locator('[name=service]').inputValue(),'raceCover');
    await go('testBeach');await act('answer:yes:0');assert.match(await text('#result-0'),/Σωστά/);
    await go('testPool');
    await act('study:practice');
    await act('study:answer:1');await act('study:next');await act('study:answer:2');
    await act('study:finish');assert.match(await text('#study h2'),/1 \/ 540/);
    await act('study:retry');assert.match(await text('.study-top'),/1 \/ 539/);
    await go('en/testPool');
    await p.selectOption('#exam-no','99');await act('study:exam');
    assert.equal(await text('#study-clock'),'60:00');
    await act('study:answer:2');
    assert.equal(await p.locator('#study [role=status]').count(),0);
    await p.evaluate(()=>{studySession.until=Date.now()-1;studyTick()});
    assert.match(await text('#study h2'),/\/ 30/);
    await go('testBoat');await act('study:exam');
    assert.match(await text('#study h2'),/Every tug/);
    await act('study:answer:0');await act('study:finish');assert.match(await text('#study h2'),/1 \/ 20/);
    await go('en/testBoat');await act('study:practice');await act('study:answer:0');
    assert.match(await text('#study [role=status]'),/Correct/);
    await go('post/0');
    await p.waitForSelector('.archive-body h2');
    assert.deepEqual(await p.evaluate(async()=>await journalSource),journal);
    for(const prefix of ['','en/']) {
      const bad=await p.evaluate(async prefix=>{
        const failures=[];
        for (let i=0;i<46;i++){
          history.replaceState(null,'','/#/'+prefix+'post/'+i);render();
          const block=$('.archive-body');
          await readJournal(block);
          if (!block.querySelector('h2')||block.textContent.length<460||block.querySelector('script,iframe')) failures.push(i);
        }
        return failures;
      },prefix);
      assert.deepEqual(bad,[]);
    }
    for (const width of [320,390,768,1440]) {
      await p.setViewportSize({width,height:820});
      for (const key of ['finder','world','costs','testPool','testBoat','checklist','renewal','compare','projects','reviews','evaluation','books','post/35']) {
        await go(key);
        if (key==='testPool'||key==='testBoat') await act('study:exam');
        if (key==='costs') await p.selectOption('#programme','poolOnly');
        if (['costs','testPool','reviews','compare'].includes(key)) await capture(key,width);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' '+width);
      }
    }
    assert.equal(await p.evaluate(()=>studyTimer),null);
    await p.clock.setFixedTime(new Date('2028-01-01T10:00:00Z'));
    assert(await p.evaluate(()=>{tuition=loadCatalogue(); return schoolIds.every(id=>!starts(id).length)&&!officeNotice();}));
    assert.deepEqual(errors,[]);
    console.log('PASS CMS, archive, redirects, courses, applications, checklists, renewals, practice and mobile layouts');
  } finally {await browser.close();}
})().catch(err=>{console.error(err.message.slice(0,510),err.stack.split('\n').slice(-4));process.exitCode=1;});
