const assert = require('node:assert/strict');

module.exports = async function interactions({ p, go, click, act, shot }) {
  const sizes = [
    [320, 420],
    [320, 480],
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [480, 320],
    [568, 320],
    [667, 375],
    [740, 360],
    [844, 390],
    [932, 430],
    [768, 1024],
    [1024, 600],
    [1440, 900],
    [1920, 1080],
    [1901, 889],
  ];
  const bad = [];
  for (const lang of ['', 'en/']) {
    await go(lang);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const issues = await p.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const results = [];
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        const hero = rect('.hero'), notice = rect('#announcement'), toggle = rect('.hero-toggle');
        if (Math.abs(hero.top - notice.bottom) > 1 || Math.abs(hero.bottom - innerHeight) > 1)
          results.push(['hero viewport', hero.top, hero.bottom, innerHeight]);
        if (notice.bottom > rect('header').top + 1 || rect('header').bottom > rect('.hero-copy').top ||
          toggle.top < notice.bottom || toggle.bottom > innerHeight + 1)
          results.push(['hero overlaps navigation or video controls']);
        if (getComputedStyle(document.querySelector('.hero')).clipPath !== 'none' ||
          getComputedStyle(document.querySelector('.cover')).clipPath !== 'none')
          results.push(['unexpected home crop']);
        const headline = document.querySelector('.hero .hero-cue');
        const first = headline.innerHTML, height = headline.offsetHeight;
        for (const [, copy] of heroCues) {
          headline.innerHTML = tr(copy);
          if (headline.offsetHeight !== height || headline.scrollWidth > headline.clientWidth + 1)
            results.push(['hero', tr(copy), 'reflow']);
        }
        headline.innerHTML = first;
        function check(name, scope, selector) {
          if (scope.scrollHeight > scope.clientHeight + 1 || scope.scrollWidth > scope.clientWidth + 1)
            results.push([name, 'overflow', scope.scrollHeight, scope.clientHeight]);
          for (const el of scope.querySelectorAll(selector)) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (
              r.x < -0.5 ||
              r.y < -0.5 ||
              r.right > innerWidth + 0.5 ||
              r.bottom > innerHeight + 0.5 ||
              el.scrollHeight > el.clientHeight + 2
            )
              results.push([name, el.textContent, r.y, r.bottom, el.clientHeight, el.scrollHeight]);
          }
        }
        menuView();
        check('root', panel, 'a,button');
        for (const key of Object.keys(groups)) {
          showCategory(key);
          check(key, panel, 'a,button');
          if ($('#directory .chapter-links').children.length !== groups[key].length)
            results.push([key, 'missing links']);
          if (mobile.matches) backToMenu();
        }
        closePanel();
        if (!mobile.matches) {
          for (const key of ['schools', 'services']) {
            mega(key);
            check(key, $('#mega'), 'a');
            mega();
          }
        }
        return results;
      });
      if (issues.length) bad.push([lang, width, height, issues.slice(0, 4)]);
      if (!lang && [390, 568, 844, 1440].includes(width)) {
        await act('menu');
        await act('section:office');
        await shot('office' + width);
        if (width <= 760) await act('backMenu');
        await act('close');
      }
    }
  }
  console.log('Menu checks', sizes.length * 2, 'viewports/languages', JSON.stringify(bad.slice(0, 5)));
  assert.equal(bad.length, 0);
  await p.setViewportSize({ width: 390, height: 844 });
  await go('');
  for (const hidden of [true, false]) {
    await p.locator('#announcement').evaluate((el, hidden) => { el.hidden = hidden; }, hidden);
    await p.waitForFunction(() => Math.abs(document.querySelector('.hero').getBoundingClientRect().bottom - innerHeight) < 1);
  }
  assert.equal(await p.locator('.water.scrub,video[src]').count(), 0);
  // Reduced motion defaults to the poster but still allows explicit play.
  await click('.hero-toggle');
  await p.waitForFunction(() => document.querySelector('.hero video').currentTime > 0);
  await click('.hero-toggle');
  assert(await p.locator('.hero video').evaluate(v => v.paused && v.loop && v.muted && v.playsInline));
  await p.locator('.hero video').evaluate(v => { v.currentTime = 23; });
  await p.waitForFunction(() => document.querySelector('.hero .hero-cue').innerText.includes('ειδικούς'));
  await p.locator('.hero video').evaluate(v => { v.currentTime = 0; });
  await p.waitForFunction(() => document.querySelector('.hero .hero-cue').innerText.includes('ναυαγοσώστης'));
  assert.equal(await p.locator('.faculty').count(), 9);
  await p.locator('.instructors').scrollIntoViewIfNeeded();
  await shot('instructors390');
  await act('instructors:next');
  await p.waitForFunction(
    () => document.querySelector('#teachers').firstElementChild.dataset.act === 'person:4',
  );
  await click('.faculty[data-act="person:4"]');
  await p.waitForSelector('dialog[open]');
  await act('close');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.waitForSelector('.water.scrub');
  assert.equal(await p.locator('.guide-leg').count(), 10);
  assert.equal(await p.locator('.guide-leg.inverse').count(), 2);
  assert(
    await p.evaluate(
      () =>
        document.querySelector('.home-guide').getBoundingClientRect().bottom <=
        document.querySelector('footer').getBoundingClientRect().top + 1,
    ),
  );
  const progress = await p.evaluate(async () => {
    const line = document.querySelector('.guide-leg i');
    const values = [];
    for (const y of [5, 100, 200, 350, 490, 300, 0]) {
      scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      values.push(line.getBoundingClientRect().height);
    }
    return values;
  });
  assert(
    progress[0] > 0 &&
      progress.slice(1, 5).every((v, i) => v > progress[i]) &&
      progress[5] < progress[4] &&
      progress[6] === 0,
    JSON.stringify(progress),
  );
  for (const selector of ['.choose', '.water', '.gear']) {
    await p.evaluate(
      (s) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - 80),
      selector,
    );
    await p.waitForTimeout(730);
    await shot('guide' + selector.slice(1));
  }
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await p.locator('.instructors').scrollIntoViewIfNeeded();
    if (width > 400) await shot('instructors1440');
    for (const fraction of [0.18, 0.68, 0.99, 0.3]) {
      await p.evaluate((f) => {
        const el = document.querySelector('.water');
        scrollTo(
          0,
          el.getBoundingClientRect().top +
            scrollY +
            f * (el.clientHeight - el.firstElementChild.clientHeight),
        );
      }, fraction);
      await p.waitForFunction((f) => {
        const v = document.querySelector('.water.decoded video');
        return v && !v.seeking && Math.abs(v.currentTime - 4 * Math.min(1, f * 1.12)) < 0.09;
      }, fraction);
      if (fraction !== 0.3) await shot('water' + width + '-' + Math.round(fraction * 100));
    }
  }
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForFunction(() => !document.querySelector('.scrub,video[src]'));
  console.log('Bidirectional video seeking, reduced motion and instructor controls ok');
  await p.evaluate(() => scrollTo(0, 0));
  await go('login');
  assert.equal(await p.locator('.home-guide').count(), 0);
  await p.waitForSelector('#student-login');
  await shot('signin1440');
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('signin390');
  await act('fillLogin');
  await p.fill('[name=studentCode]', 'WRONG');
  await click('#student-login .btn');
  assert(await p.locator('#login-error').innerText());
  await act('fillLogin');
  await click('#student-login .btn');
  await p.waitForSelector('.student-space');
  assert.equal(await p.locator('.access-state.active').count(), 0);
  await shot('portal390');
  await act('officePreview');
  await act('access:beach');
  await shot('grant390');
  await act('studentLibrary');
  await p.waitForSelector('.course-items');
  assert.equal(await p.locator('.course-items').count(), 1);
  assert.equal(await p.locator('.library-course').count(), 3);
  assert.equal(await p.locator('[data-act="complete:aid:0"]').count(), 0);
  await shot('library390');
  await act('complete:beach:0');
  await click('.course-items details:nth-child(2) summary');
  await click('.course-items .film');
  await p.waitForSelector('dialog.cinema[open]');
  assert.equal(await p.locator('iframe').count(), 0);
  await act('close');
  await act('complete:beach:1');
  await click('.tabs a:first-child');
  await p.waitForSelector('progress[value="2"]');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    for (const lang of ['', 'en/']) {
      for (const path of ['', '/library', '/schedule', '/file']) {
        await go(lang + 'profile' + path);
        await p.waitForFunction((path) => part === path.slice(1), path);
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          lang + path + ' ' + width,
        );
        if (!lang && width === 1440) await shot('portal1440' + path.slice(1));
      }
    }
  }
  await act('officePreview');
  await act('access:beach');
  await act('studentLibrary');
  await p.waitForSelector('.library-course');
  assert.equal(await p.locator('.course-items').count(), 0);
  await act('logout');
  await p.waitForSelector('#student-login');
  await go('profile/file');
  assert.equal(await p.locator('.student-space').count(), 0);
  await p.reload();
  await go('');
  console.log('Demo login, approvals, revocation, progress, responsive student tabs and sign-out ok');
};
