// Playwright. Exercise the hosted hash router without connecting to a real school or payment processor.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const errors = [];
  try {
    for (const lang of ['el', 'en']) {
      const en = lang === 'en',
        base = 'https://test.enak/#/' + (en ? 'en/' : '') + 'registration';
      const p = await browser.newPage({
        locale: 'el-GR',
        reducedMotion: 'reduce',
        viewport: { width: en ? 1366 : 360, height: 800 },
      });
      p.setDefaultTimeout(12000);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.clock.setFixedTime(new Date('2026-12-29T13:00:00Z'));
      await p.route('**/*', (r) => {
        const url = new URL(r.request().url());
        if (url.origin !== 'https://test.enak' || r.request().method() !== 'GET') {
          errors.push(url.href);
          return r.abort();
        }
        if (url.pathname === '/content.php' && !url.search)
          return r.fulfill({ json: { entries: [], media: [] } });
        if (r.request().resourceType() === 'document')
          return r.fulfill({ path: path.resolve('index.html'), contentType: 'text/html' });
        return r.abort();
      });
      const act = (key) =>
        p
          .locator('[data-act="' + key + '"]')
          .first()
          .click();
      const submit = () => p.click('#enrol button:not([type])');
      const field = (name) => '#enrol [name="' + name + '"]';
      const validate = async (route = '') => {
        await p.waitForURL(base + route);
        assert.equal(await p.locator('dialog[open]').count(), 0);
        assert.equal(await p.locator('main h1').count(), 1);
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          p.viewportSize().width,
          route,
        );
        assert.doesNotMatch(await p.innerText('main'), /undefined|NaN|\[object Object\]/);
        if (process.env.REGISTRATION_IMAGES)
          await p.screenshot({
            path: path.join(
              process.env.REGISTRATION_IMAGES,
              lang + '-' + (route.slice(1) || 'entry') + '.png',
            ),
          });
      };
      await p.goto(base + '/payment');
      await p.waitForFunction(() => window.enakReady);
      await validate();
      await act('registerClass');
      assert.equal(await p.locator('input[name=course]:invalid').count(), en ? 4 : 6);
      await p.check(en ? '[data-offer=greek]' : '[data-offer=full]');
      await act('registerClass');
      await validate();
      const dates = p.locator('[data-change^="date:"]');
      assert.equal(await dates.count(), en ? 1 : 3);
      const target = await dates.last().selectOption({ index: 1 });
      if (!en) {
        await act('addCourse');
        await validate('/choose');
        await p.check('[data-offer=poolOnly]');
        await act('registerClass');
        assert(await p.locator('#enrol button:not([type])').isDisabled());
        await act('remove:1');
        assert.equal(await dates.last().inputValue(), target[0]);
        assert.match(await p.innerText('header'), /\(1\)/);
      }
      await submit();
      await validate('/details');
      await submit();
      assert.equal(await p.evaluate(() => step), 1);
      await act('example');
      await p.fill(field('first'), '   ');
      await p.fill(field('mobile'), '123');
      await p.fill(field('tax'), '123');
      await p.fill(field('birth'), '2026-01-01');
      assert.equal(await p.locator('#enrol input:invalid').count(), 4);
      await act('example');
      await p.fill(field('first'), 'Test');
      await submit();
      await validate('/application');
      await p.goBack();
      await validate('/details');
      assert.equal(await p.inputValue(field('first')), 'Test');
      await p.goForward();
      await validate('/application');
      await p.selectOption(field('level'), 'sports');
      assert.equal(await p.locator(field('sport')).count(), en ? 0 : 1);
      if (!en) await p.fill(field('sport'), 'Demo');
      await p.fill(field('degree'), 'Demo Studies');
      await p.setInputFiles('#photo', {
        name: 'wrong.jpg',
        mimeType: 'text/plain',
        buffer: Buffer.from('abc'),
      });
      assert(await p.innerText('#photo-error'));
      assert(await p.locator('#photo:invalid').count());
      await p.setInputFiles('#photo', {
        name: 'photo.jpg',
        mimeType: 'image/jpeg',
        buffer: fs.readFileSync('media/gear/binoculars.jpg'),
      });
      await p.selectOption(field('invoice'), 'yes');
      const company = {
        company: 'Test',
        occupation: 'Sales',
        doy: 'Office',
        address: 'Test 1',
        vat: en ? 'EL123456789' : '123456789',
        tel: '+30 210 000 0000',
      };
      assert.equal(await p.locator('#invoice-fields input:required').count(), Object.keys(company).length);
      for (const [name, value] of Object.entries(company)) await p.fill(field(name), value);
      await p.fill(field('vat'), '123');
      assert(await p.locator('[name=vat]:invalid').count());
      await p.fill(field('vat'), company.vat);
      await p.selectOption(field('invoice'), 'no');
      assert.equal(await p.locator('#invoice-fields input').count(), 0);
      await p.selectOption(field('invoice'), 'yes');
      assert.equal(await p.inputValue(field('vat')), company.vat);
      assert(await p.evaluate(() => photo instanceof File && photo.size > 0));
      await p.selectOption(field('via'), 'search');
      await p.fill(field('comments'), '<b>sample</b>');
      await p.fill(field('facebook'), '@test');
      await p.fill(field('code'), 'TEST');
      const declaration = await p.locator(field('fit')).locator('..').innerText();
      if (en) assert.doesNotMatch(declaration, /swim/);
      else assert.match(declaration, /κολυμπήσω/);
      for (const name of ['fit', 'terms', 'privacy', 'media'])
        assert.equal(await p.isChecked(field(name)), false);
      for (const name of ['fit', 'terms']) await p.check(field(name));
      await submit();
      assert.equal(await p.evaluate(() => step), 2);
      await p.check(field('privacy'));
      await submit();
      await validate('/review');
      const review = await p.innerText('#enrol');
      for (const value of [...Object.values(company), 'photo.jpg', '<b>sample</b>', '@test', 'TEST'])
        assert(review.includes(value), value);
      await act('step:2');
      assert.equal(await p.inputValue(field('comments')), '<b>sample</b>');
      assert(await p.evaluate(() => photo instanceof File));
      await act('lang');
      await p.waitForSelector('html[lang="' + (en ? 'el' : 'en') + '"]');
      assert.equal(await p.locator(field('sport')).count(), en ? 1 : 0);
      await act('lang');
      await p.waitForSelector('html[lang="' + lang + '"]');
      await submit();
      await validate('/review');
      await p.check(field('confirm'));
      await act('step:1');
      await p.fill(field('last'), 'Updated');
      await submit();
      await submit();
      assert(!(await p.isChecked(field('confirm'))));
      await p.check(field('confirm'));
      await submit();
      await validate('/payment');
      await act('fail');
      await act('retry');
      await act('cancel');
      await act('retry');
      await act('pay');
      await p.goBack();
      await p.waitForTimeout(1000);
      assert.equal(await p.evaluate(() => receipt), null);
      await validate('/review');
      await p.uncheck(field('confirm'));
      await p.goForward();
      await p.waitForFunction(() => step === 3 && location.hash.endsWith('/review'));
      assert.equal(await p.locator('[data-act=pay]').count(), 0);
      await p.check(field('confirm'));
      await submit();
      await act('pay');
      await validate('/complete');
      assert(await p.evaluate(() => !photo && !basket.length && !Object.keys(draft).length));
      const [file] = await Promise.all([p.waitForEvent('download'), act('calendar')]);
      const ics = fs.readFileSync(await file.path(), 'utf8');
      assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, en ? 1 : 3);
      assert(ics.includes('DTSTART;VALUE=DATE:' + target[0].replaceAll('-', '')));
      await act('forget');
      await validate();
      assert.equal(await p.evaluate(() => receipt), null);
      await p.close();
      console.log(
        'PASS',
        lang,
        'registration, edit, browser history, invoice, file, consent, retry, receipt and calendar',
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
