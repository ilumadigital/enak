// File-based regression test. Run with node tests/ui.cjs after installing Playwright.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const root = path.resolve(__dirname, '..'),
  index = path.join(root, 'index.html'),
  fixtures = process.env.ENAK_FIXTURES,
  url = fixtures ? 'https://preview.test/' : require('node:url').pathToFileURL(index).href;
const out = path.join(process.cwd(), 'test-results', 'ui');
fs.mkdirSync(out, { recursive: true });
const errors = [],
  unexpected = [];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    const p = await browser.newPage({ locale: 'el-GR', reducedMotion: 'reduce' });
    // Pin the intake date without changing the browser animation clock.
    await p.addInitScript(()=>{
      const OriginalDate=window.Date;
      window.Date=class extends OriginalDate {
        constructor(...args){super(...(args.length?args:['2026-12-28T10:00:00Z']));}
      };
    });
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.stack);
    });
    p.setDefaultTimeout(4500);
    let preview;
    const mapped = {};
    if (fixtures) {
      // Mock the Media endpoint while retaining the preview-only student and checkout flows.
      preview = fs.readFileSync(index, 'utf8').replace(/^const hosted = .*;$/m, 'const hosted = false;');
      const meta = {};
      require('node:vm').runInNewContext(
        fs.readFileSync(path.join(root, 'src/media.js'), 'utf8') + ';Object.assign(this,{images,portraits,bookCovers,logo,heroImg,fileUrl})',
        meta,
      );
      for (const [slot, id] of Object.entries(meta.images)) mapped[meta.fileUrl(id)] = 'img' + slot + '.webp';
      meta.portraits.forEach((s, i) => (mapped[s] = 'p' + i + '.webp'));
      mapped[meta.heroImg] = 'a-89.jpg';
      mapped[meta.logo] = 'ENAK.png';
      for (const [code, id] of Object.entries(meta.bookCovers)) mapped[meta.fileUrl(id)] = code + '.webp';
    }
    const mediaRoute = (route) => {
      const req = route.request(), u = new URL(req.url());
      if (fixtures && req.method() === 'GET' && u.origin === 'https://preview.test') {
        if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: preview });
        if (/^\/media\/gear\/(tube\.webp|binoculars\.jpg|kit\.webp)$/.test(u.pathname))
          return route.fulfill({ path: path.join(root, u.pathname) });
        if (/^\/media\/enak-(?:hero\.jpg|(?:hero|mobile)\.mp4)$/.test(u.pathname))
          return route.fulfill({ path: path.join(root, u.pathname) });
        const f = mapped[u.pathname + u.search];
        if (f && fs.existsSync(path.join(fixtures, f))) return route.fulfill({ path: path.join(fixtures, f) });
      }
      unexpected.push(u.href);
      return route.abort();
    };
    await p.route(/^https?:/, mediaRoute);
    const click = async (selector) => p.locator(selector).first().click({ timeout: 4000 });
    const act = (v) => click('[data-act="' + v + '"]');
    const shot = async (n) => {
      await p.waitForTimeout(70);
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.race([
          new Promise((r) => setTimeout(r, 500)),
          Promise.all(
            [...document.images]
              .filter(
                (el) =>
                  !el.closest('details:not([open])') &&
                  el.getClientRects().length &&
                  el.offsetWidth > 0 &&
                  el.getBoundingClientRect().right > 0 &&
                  el.getBoundingClientRect().left < innerWidth &&
                  (!document.querySelector('dialog[open]') || el.closest('dialog')) &&
                  el.getBoundingClientRect().top < innerHeight &&
                  el.getBoundingClientRect().bottom > 0,
              )
              .map((el) => el.decode().catch(() => {})),
          ),
        ]);
      });
      if (fixtures) {
        const bad = await p.evaluate(() =>
          [...document.images]
            .filter(
              (el) =>
                !el.closest('details:not([open])') &&
                el.getClientRects().length &&
                el.offsetWidth > 0 &&
                el.getBoundingClientRect().right > 0 &&
                el.getBoundingClientRect().left < innerWidth &&
                (!document.querySelector('dialog[open]') || el.closest('dialog')) &&
                el.getBoundingClientRect().top < innerHeight &&
                el.getBoundingClientRect().bottom > 0 &&
                !el.naturalWidth,
            )
            .map((el) => el.src),
        );
        assert.equal(bad.length, 0, n + ' image failures ' + bad.join(', '));
      }
      await p.screenshot({ path: path.join(out, n + '.png') });
    };
    const go = async (h) => {
      await p.goto(url + '#/' + h);
      await p.waitForFunction((h) => page === (h.replace(/^en\//, '').split('/')[0] || 'home'), h);
      await p.waitForFunction(() => document.fonts.status === 'loaded');
    };
    await go('');
    assert.deepEqual(
      await p.evaluate(() => [
        filmNames.length,
        new Set(filmIds).size,
        albumIds.flat().length,
        people.length,
        stories.length,
      ]),
      [41, 40, 84, 12, 46],
    );
    console.log('metadata ok');
    for (const device of ['iPhone 13', 'Pixel 5']) {
      const touch = await browser.newPage({
        ...require('playwright').devices[device],
        reducedMotion: 'reduce',
      });
      touch.setDefaultTimeout(5000);
      touch.on('pageerror', (e) => errors.push(e.message));
      await touch.route(/^https?:/, mediaRoute);
      await touch.goto(url);
      await touch.tap('[data-act=menu]');
      await touch.tap('[data-act="section:office"]');
      const position = await touch.evaluate(() => [innerWidth, innerHeight, panel.scrollHeight]);
      assert.equal(position[1], position[2]);
      await touch.tap('.back-level');
      await touch.tap('.menu-head .account-link');
      await touch.tap('[data-act=fillLogin]');
      await touch.tap('#student-login .btn');
      await touch.tap('[data-act=officePreview]');
      await touch.tap('[data-act="access:pool"]');
      await touch.tap('[data-act=studentLibrary]');
      await touch.tap('[data-act="complete:pool:0"]');
      await touch.tap('[data-act=logout]');
      await touch.waitForSelector('#student-login');
      await touch.close();
      console.log('Touch emulation in Chromium', device, 'ok');
    }
    await require('./interactions.cjs')({ p, go, click, act, shot });
    if (process.env.FEATURES_ONLY) {
      assert.deepEqual(errors, []);
      assert.deepEqual(unexpected, []);
      return;
    }
    const client = await p.context().newCDPSession(p);
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const domRoot = await client.send('DOM.getDocument');
    const el = await client.send('DOM.querySelector', { nodeId: domRoot.root.nodeId, selector: 'h1' });
    const used = await client.send('CSS.getPlatformFontsForNode', el);
    assert(used.fonts.some((f) => f.familyName.includes('Google Sans')));
    console.log('font', used.fonts[0].familyName);
    await client.detach();
    for (const [width, height] of [
      [1440, 960],
      [390, 844],
      [320, 690],
      [768, 1024],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      await go('');
      await shot('home' + width);
      if (width === 1440 || width === 390) {
        await act('scroll:dates');
        await shot('dates' + width);
        await p.evaluate(() => scrollTo(0, 0));
        await p.locator('.choose').scrollIntoViewIfNeeded();
        await shot('choice' + width);
        await p.evaluate(() => scrollTo(0, 0));
      }
      await act('menu');
      await shot('menu' + width);
      await act('close');
      if (width > 760) {
        await act('mega:schools');
        await shot('mega' + width);
        await click('#mega a[href="#/beach"]');
        await p.waitForSelector('#booking');
      }
      for (const route of ['beach', 'team', 'gallery', 'post/0', 'eclass', 'classes', 'schools']) {
        await go(route);
        await shot(route.replace('/', '') + width);
      }
      await click('main [data-act^="buy:"]');
      await shot('list' + width);
      assert.equal(await p.locator('dialog[open]').count(),0);
      await p.reload();
    }
    console.log('viewport screenshots ok');
    const hrefs = await p.evaluate(() => [
      ...Object.keys(labels).filter((x) => !['error', 'shop'].includes(x)),
      ...stories.map((_, i) => 'post/' + i),
    ]);
    const overflow = [];
    for (const width of [320, 390, 768, 1440, 1920]) {
      await p.setViewportSize({ width, height: 900 });
      for (const lang of ['', 'en/']) {
        const report = await p.evaluate(
          ({ hrefs, lang }) => {
            let bad = [];
            for (const route of hrefs) {
              history.replaceState(null, '', '#/' + lang + route);
              render();
              const width = document.documentElement.scrollWidth;
              if (
                width > innerWidth + 1 ||
                !document.querySelector('main h1') ||
                /undefined|\[object Object\]/.test(content.textContent) ||
                /404/.test(content.querySelector('h1')?.textContent) ||
                document.querySelector('dialog[open]')?.scrollWidth > innerWidth + 1
              )
                bad.push([innerWidth, lang + route, width]);
            }
            return bad;
          },
          { hrefs, lang },
        );
        overflow.push(...report);
      }
    }
    console.log(
      'route checks',
      hrefs.length * 10,
      'issues',
      overflow.length,
      JSON.stringify(overflow.slice(0, 20)),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await go('pool');
    await click('.fixedbuy button');
    await p.selectOption('[data-change="discount:0"]', 'student');
    assert.equal(await p.evaluate(() => total()), 30200);
    await click('#enrol button:not([type])');
    await shot('student');
    await click('#enrol button:not([type])');
    assert.equal(await p.evaluate(() => step), 1);
    await act('example');
    await click('#enrol button:not([type])');
    await act('example');
    await p.selectOption('[name=invoice]', 'yes');
    assert.equal(await p.locator('[name=company]').count(), 1);
    await p.selectOption('[name=invoice]', 'no');
    await p.check('[name=fit]');
    await p.check('[name=terms]');
    await p.check('[name=privacy]');
    await click('#enrol button:not([type])');
    await act('step:2');
    assert(await p.locator('[name=fit]').isChecked());
    await click('#enrol button:not([type])');
    await p.check('[name=confirm]');
    await click('#enrol button:not([type])');
    await shot('pay');
    await act('fail');
    await act('retry');
    await act('cancel');
    await act('retry');
    await act('pay');
    await p.waitForSelector('[data-act="print:form"]');
    await shot('success');
    await p.evaluate(() => {
      window.print = () => {};
      printDoc('form');
    });
    await p.pdf({
      path: path.join(out, 'application-demo.pdf'),
      format: 'A4',
      margin: { top: '12mm', bottom: '12mm', left: '15mm', right: '15mm' },
    });
    await p.evaluate(() => printDoc('plan'));
    await p.pdf({ path: path.join(out, 'plan-demo.pdf'), format: 'A4' });
    assert.equal(await p.evaluate(() => receipt.amount), 30200);
    const studentCode = await p.evaluate(() => receipt.code);
    await click('.enrol-login a');
    await act('fillLogin');
    assert.equal(await p.inputValue('[name=studentCode]'), studentCode);
    await click('#student-login .btn');
    await act('officePreview');
    assert.equal(await p.locator('#permissions .chip').count(), 1);
    await act('access:pool');
    await act('studentLibrary');
    await p.waitForSelector('[data-act="complete:pool:0"]');
    await click('.tabs a:last-child');
    await p.waitForSelector('main [data-act="print:form"]');
    await act('forget');
    await p.waitForSelector('#student-login');
    assert.equal(await p.evaluate(() => receipt), null);
    await go('gallery');
    await act('filter:1');
    await act('photo:0');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.getAttribute('#panel', 'data-photo'), '1');
    await act('close');
    await go('videos');
    await act('film:18');
    assert.equal(await p.locator('iframe').count(), 0);
    await act('close');
    await go('aid');
    await p.selectOption('#offer', 'double');
    await p.selectOption('#slot', '1');
    await click('.fixedbuy button');
    assert.deepEqual(await p.evaluate(() => [basket[0].n, total()]), [1, 14000]);
    await act('lang');
    await p.waitForSelector('html[lang="en"]');
    await act('cart');
    assert.match(await p.innerText('#enrol'), /Greek \+ EFR/);
    await go('');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.reload();
    await p.waitForTimeout(300);
    await shot('intro');
    assert.equal(await p.locator('#intro .edge,#intro output,#intro .progress').count(), 0);
    assert.equal(await p.locator('body > :first-child').getAttribute('id'), 'intro');
    assert.equal(
      await p.locator('#intro').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(255, 255, 255)',
    );
    assert.equal(await p.locator('.acronym').textContent(), 'ΕΝΑΚ');
    await p.waitForTimeout(1040);
    await shot('mark');
    await p.waitForSelector('#intro[hidden]', { state: 'attached' });
    await p.setViewportSize({ width: 1440, height: 960 });
    await act('lang');
    await p.waitForTimeout(300);
    await shot('english');
    assert.equal(await p.locator('.acronym').textContent(), 'HLAC');
    await p.waitForTimeout(1090);
    await shot('hlac');
    await p.waitForSelector('#intro[hidden]', { state: 'attached' });
    await p.locator('.gear').scrollIntoViewIfNeeded();
    await p.waitForTimeout(320);
    await shot('gear');
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(overflow, []);
    console.log('Passed checkout, recovery, media, navigation, motion and network assertions.');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
