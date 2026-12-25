const assert = require('node:assert/strict');

module.exports = async function interactions({ p, go, click, act, shot }) {
  const sizes = [
    [320, 480],
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [568, 320],
    [667, 375],
    [740, 360],
    [844, 390],
    [932, 430],
    [768, 1024],
    [1024, 600],
    [1440, 900],
    [1920, 1080],
  ];
  const bad = [];
  for (const lang of ['', 'en/']) {
    await go(lang);
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const issues = await p.evaluate(() => {
        const results = [];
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
};
