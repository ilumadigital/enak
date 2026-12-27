// Run node tests/legal.cjs from the repository after building the site.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    const p = await b.newPage({locale:'el-GR',reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href + '#/legal');
    const capture = async name => {
      if (!process.env.POLICY_IMAGES) return;
      await p.screenshot({path:path.join(process.env.POLICY_IMAGES,name+'.png')});
    };
    for (const width of [1440,390,320,768]) {
      await p.setViewportSize({width,height:900});
      const result = await p.evaluate(() => {
        const ids = Object.keys(legalDocs);
        const bad = [];
        for (const prefix of ['', 'en/']) {
          for (const key of ['legal', ...ids, ...Object.keys(pageGuides)]) {
            history.replaceState(null,'','#/'+prefix+key);
            render();
            if (document.documentElement.scrollWidth > innerWidth+1) bad.push([key, 'overflow']);
            if (key === 'legal') {
              const links = [...document.querySelectorAll('main .policy-item')].map(a=>a.hash);
              if (links.length!==ids.length || ids.some(id=>!links.includes('#/'+prefix+id))) bad.push([key,'incomplete']);
            } else if (legalDocs[key]) {
              if (document.querySelectorAll('main article section').length < legalDocs[key].sections.length ||
                  !document.querySelector('main .policy-note') ||
                  !document.querySelector('main .policy-external')) bad.push([key,'missing policy']);
            } else if (document.querySelectorAll('main .guide-copy section').length!==pageGuides[key].length) {
              bad.push([key, 'missing guide']);
            }
          }
        }
        history.replaceState(null,'','#/legal');
        render();
        return [ids.length,Object.keys(pageGuides).length,bad];
      });
      console.log(width, result);
      assert.deepEqual(result,[20,24,[]]);
      await capture('index-'+width);
      await p.fill('#policy-query','υδατογραφημα');
      assert(await p.locator('main a[href="#/books-terms"]').isVisible());
      await p.fill('#policy-query','zzzzz');
      assert.equal(await p.locator('.policy-item:visible').count(),0);
      await p.fill('#policy-query','');
      await p.click('main a[href="#/student-privacy"]');
      await p.waitForSelector('.policy-layout');
      await capture('student-'+width);
      if (width <= 760) await p.click('[data-act=policyToggle]');
      await p.click('[data-act="policySection:2"]');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'policy-2');
    }
    await p.evaluate(()=>visit('withdrawal'));
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=downloadNotice]')]);
    assert(fs.readFileSync(await download.path(),'utf8').includes('υπαναχωρώ'));
    await p.emulateMedia({media:'print'});
    assert(await p.locator('main article').isVisible());
    assert(!await p.locator('header').isVisible());
    await p.emulateMedia({media:'screen'});
    await p.evaluate(()=>{ addItem('beach','coast',0);checkout(2); });
    await p.fill('#enrol [name=comments]','Δοκιμή');
    const [tab]=await Promise.all([p.waitForEvent('popup'),p.click('#enrol a[href="#/training-terms"]')]);
    await tab.waitForSelector('main .policy-layout');
    assert(tab.url().endsWith('#/training-terms'));
    await tab.close();
    assert.equal(await p.inputValue('#enrol [name=comments]'),'Δοκιμή');
    assert.equal(await p.isChecked('[name=media]'),false);
    assert.deepEqual(errors,[]);
    console.log('PASS directory, guides, search, contents, download, print, separate enrolment tab');
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
