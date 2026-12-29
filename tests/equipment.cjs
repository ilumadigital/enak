// Playwright. Check both WebGL and static product links with no outbound requests.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const url = require('node:url').pathToFileURL(path.resolve('index.html')).href;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  const errors = [];
  try {
    for (const [width, height, lang, webgl] of [
      [1366, 820, '', true],
      [360, 780, 'en/', false],
      [320, 568, '', false],
    ]) {
      const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      p.setDefaultTimeout(16000);
      p.on('pageerror', (err) => errors.push(err.message));
      await p.route(/^https?:/, (r) => {
        errors.push(r.request().url());
        return r.abort();
      });
      if (!webgl)
        await p.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...params) {
            return type.startsWith('webgl') ? null : get.call(this, type, ...params);
          };
        });
      await p.goto(url + '#/' + lang);
      await p.waitForFunction(() => window.enakReady);
      const cards = p.locator('.academy-stats a');
      assert.equal(await cards.count(), 4);
      const contrast = async (card) => {
        await p.waitForFunction(
          (el) => {
            const style = getComputedStyle(el);
            return (
              style.backgroundColor === 'rgb(191, 30, 46)' &&
              ['b', 'span', 'svg'].every(
                (sel) => getComputedStyle(el.querySelector(sel)).color === 'rgb(255, 255, 255)',
              )
            );
          },
          await card.elementHandle(),
        );
      };
      for (let i = 0; i < 4; i++) {
        const card = cards.nth(i);
        await card.hover();
        await contrast(card);
      }
      await p.mouse.move(1, 1);
      await p.keyboard.press('Tab');
      await cards.first().focus();
      for (let i = 0; i < 4; i++) {
        if (i) await p.keyboard.press('Tab');
        assert(await cards.nth(i).evaluate((el) => el.matches(':focus-visible')));
        await contrast(cards.nth(i));
      }
      const active = p.locator('.gear-product[aria-hidden=false]');
      const options = p.locator('.gear-options button');
      const shot = async (n) => {
        if (process.env.GEAR_IMAGES)
          await p.screenshot({
            path: path.join(process.env.GEAR_IMAGES, 'gear-' + width + '-' + n + '.png'),
          });
      };
      const verify = async (index) => {
        await p.waitForFunction(
          (i) => document.querySelectorAll('.gear-options button')[i].getAttribute('aria-pressed') === 'true',
          index,
        );
        assert.equal(await active.count(), 1);
        assert.equal(await active.getAttribute('tabindex'), '0');
        assert.match(await active.getAttribute('href'), /^https:\/\/shop\.enak\.gr\/product\//);
        assert.equal(await active.getAttribute('rel'), 'noopener noreferrer');
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        assert.equal(await p.locator('.gear-shop').getAttribute('href'), 'https://shop.enak.gr/');
      };
      await p.locator('.gear-stage').scrollIntoViewIfNeeded();
      await p.waitForFunction(() =>
        [...document.querySelectorAll('.gear-stage img')].every((im) => im.naturalWidth > 0),
      );
      for (const i of [1, 2, 0]) {
        await options.nth(i).click();
        await verify(i);
      }
      assert(await p.locator('.gear-stage canvas').isHidden());
      assert.equal(await p.locator('.gear-motion').count(), 0);
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      await p.waitForSelector('.gear-motion');
      await p.evaluate(() => document.fonts.ready);
      const scroll = (progress) =>
        p.evaluate((progress) => {
          const root = document.querySelector('#equipment'),
            pin = root.firstElementChild;
          const offset = progress * (root.offsetHeight - pin.offsetHeight);
          scrollTo({
            top:
              root.getBoundingClientRect().top +
              scrollY -
              parseFloat(getComputedStyle(root).scrollMarginTop) +
              offset,
            behavior: 'instant',
          });
        }, progress);
      await scroll(0.08);
      if (height >= 690) {
        await verify(0);
        if (webgl) {
          await p.waitForSelector('.gear-stage canvas:not([hidden])');
          assert(
            await p.evaluate(
              () => document.querySelector('.gear-stage canvas').getContext('webgl').getError() === 0,
            ),
          );
        } else assert(await p.locator('.gear-stage canvas').isHidden());
        await shot(0);
        await scroll(0.55);
        await verify(1);
        await scroll(0.92);
        await verify(2);
        await scroll(0.08);
        await verify(0);
        await options.nth(1).press('Enter');
        await verify(1);
        await p.mouse.move(width * 0.8, height * 0.55);
        await shot(1);
      } else {
        await options.nth(1).click();
        await verify(1);
      }
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.waitForSelector('.gear-motion', { state: 'detached' });
      await p.waitForSelector('.gear-stage canvas', { state: 'hidden' });
      await options.nth(2).click();
      await verify(2);
      await p.evaluate(() => checkout(0));
      await p.waitForSelector('main .registration-choices');
      await p.close();
      console.log(
        'PASS',
        width,
        'stats, pointer and keyboard, product selection and',
        webgl ? 'WebGL' : 'fallback',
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
