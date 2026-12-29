// Run from the checkout with jsdom 26 available. No network or external scripts.
const { JSDOM, VirtualConsole } = require('jsdom'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path');
const errors = [],
  vc = new VirtualConsole();
vc.on('jsdomError', (e) => {
  errors.push(e.message);
  console.error(String(e.message).slice(0, 200), e.detail?.stack?.slice(0, 500));
});
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const dom = new JSDOM(html, {
  url: 'file:///enak/index.html',
  virtualConsole: vc,
  runScripts: 'dangerously',
  beforeParse(w) {
    const BrowserDate=w.Date;
    w.Date=class extends BrowserDate {
      constructor(...args) {super(...(args.length?args:['2026-12-28T10:00:00Z']));}
    };
    w.matchMedia = () => ({ matches: true });
    w.scrollTo = () => {};
    w.Element.prototype.getAnimations = () => [];
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  },
});
const { window: w } = dom;
// jsdom rejects hash-only pushState on file: URLs. Real history navigation runs in Playwright.
w.history.pushState = w.history.replaceState = (_, title, hash) => dom.reconfigure({ url: new URL(hash, w.location.href).href });
const doc = w.document,
  $ = (s) => doc.querySelector(s),
  all = (s) => [...doc.querySelectorAll(s)],
  run = (s) => w.eval(s);
const click = (s) => {
    assert($(s), 'missing ' + s);
    $(s).click();
  },
  action = (a) => click('[data-act="' + a + '"]');
const submit = () => click('#enrol button:not([type])');
function change(sel, value) {
  const input = $(sel);
  assert(input, sel);
  input.value = value;
  for (const name of ['input', 'change']) input.dispatchEvent(new w.Event(name, { bubbles: true }));
}
const go = (route = '') => {
  dom.reconfigure({ url: 'file:///enak/index.html#/' + route });
  w.render();
};
async function test() {
  assert.equal($('.hero-cue').textContent, 'Γίνεναυαγοσώστης.');
  assert.equal($('h1').textContent,run('sectionCopy("Home").title').replace('&amp;', '&'));
  assert.equal(run('stories.length'), 46);
  assert.equal(run('new Set(filmIds).size'), 40);
  assert.equal(run('filmNames.length'), 41);
  assert(!/[\p{Extended_Pictographic}\u2190-\u21ff\u2600-\u27ff\ufe0f]/u.test(html), 'Use SVG for icons');
  const ids = run(
    'Object.keys(labels).filter(x=>!["error","shop"].includes(x)).concat(stories.map((_,i)=>"post/"+i))',
  );
  ids.push(...['hotels', 'municipal', 'coverage', 'business', 'services','eventCover','raceCover'].map((s) => 'quote/' + s));
  ids.push('aid/workplace-first-aid','post/health','post/water','checklist/beach','checklist/pool','renewal/pool','renewal/beach',...run('schoolIds').map(id=>'interest/'+id));
  const links = new Set();
  for (const lang of ['', 'en/'])
    for (const id of ids) {
      go(lang + id);
      assert($('main h1'), id);
      // The privacy policy includes the Google postal address in CA 94043.
      assert(!/\b404\b|undefined|\[object Object\]/.test($('main').textContent), lang + id);
      for (const a of all('a[href^="#/"]')) links.add(a.hash.replace(/^#\/(en\/)?/, ''));
      assert.equal(new Set(all('[id]').map((x) => x.id)).size, all('[id]').length);
    }
  for (const ref of links) assert(!ref || ids.includes(ref), ref);
  console.log('Routes', ids.length * 2, 'destinations', links.size);
  for (const [old, id] of Object.entries(run('legacy'))) {
    go(old + '/');
    assert.equal(run('page+(part?"/"+part:"")'), id, old);
  }
  go('student-registration/?lang=en');
  assert.equal(doc.documentElement.lang, 'en');
  assert.equal(run('page'), 'registration');
  assert.equal(run('money(34000)'), '€340');
  assert.equal(run('money(790)'), '€7.90');
  console.log('Legacy aliases', run('Object.keys(legacy).length'));
  go();
  action('mega:schools');
  assert.equal(all('.fly img').length, 5);
  action('menu');
  action('close');
  action('pick:pool');
  assert($('#picked').textContent.includes('410'));
  go('team');
  assert.equal(all('.person').length, 12);
  action('person:5');
  action('close');
  go('gallery');
  assert.equal(all('.photos img').length, 84);
  action('filter:1');
  assert.equal(all('.photos img').length, 10);
  action('photo:0');
  action('photo:1');
  action('close');
  go('videos');
  assert.equal(all('.story').length, 41);
  action('film:18');
  assert(!$('iframe'));
  action('stream:18');
  assert($('iframe').src.includes('GXgtQBJr2hg'));
  action('close');
  go('news');
  assert.equal(all('.story').length, 48);
  change('#query', 'πισινα');
  assert(all('.story').length > 0);
  go('pool');
  click('.fixedbuy button');
  change('[data-change="discount:0"]', 'student');
  assert.equal(run('total()'), 30200);
  submit();
  submit();
  assert.equal(run('step'), 1);
  action('example');
  submit();
  assert.equal(run('step'), 2);
  action('example');
  change('[name=invoice]', 'yes');
  assert($('[name=company]'));
  change('[name=invoice]', 'no');
  change('[name=level]', 'sports');
  assert($('[name=sport]').required);
  change('[name=sport]', 'test');
  click('[name=fit]');
  click('[name=terms]');
  click('[name=privacy]');
  submit();
  assert.equal(run('step'), 3);
  action('step:2');
  assert($('[name=fit]').checked);
  submit();
  click('[name=confirm]');
  submit();
  action('fail');
  action('retry');
  action('cancel');
  action('retry');
  action('pay');
  await new Promise((r) => setTimeout(r, 950));
  assert.equal(run('receipt.amount'), 30200);
  assert.equal(run('basket.length'), 0);
  assert(!$('dialog[open]'));
  go('profile/file');
  assert($('#student-login'));
  assert(!$('[data-act="forget"]'));
  action('fillLogin');
  assert.equal($('[name=studentCode]').value, run('receipt.code'));
  assert.equal($('[name=studentEmail]').value, 'demo@example.invalid');
  change('[name=studentCode]', 'wrong');
  click('#student-login .btn');
  assert(!run('signedIn'));
  assert($('#login-error').textContent);
  action('fillLogin');
  click('#student-login .btn');
  assert(run('signedIn'));
  go('profile/library');
  assert.equal(all('.library-course').length, 1);
  assert(!$('.course-items'));
  action('officePreview');
  assert(!$('[data-act="access:beach"]'));
  action('access:pool');
  action('studentLibrary');
  assert($('.course-items'));
  action('complete:pool:0');
  go('en/profile');
  assert.equal($('.student-progress').value, 1);
  action('officePreview');
  action('access:pool');
  action('close');
  go('profile/library');
  assert(!$('.course-items'));
  go('profile/file');
  action('forget');
  assert(!run('signedIn'));
  assert(!$('#paper').innerHTML);
  assert($('#student-login'));
  for (const key of run('Object.keys(offers)')) {
    const def = run('createStudent([{k:"' + key + '",n:1}],"demo@example.invalid","test")');
    const included = run('offers["' + key + '"].slice(2)');
    assert.deepEqual(Array.from(def.courses, (x) => x.id).sort(), Array.from(included).sort());
    assert(def.courses.every((c) => !c.approved));
  }
  assert.equal(run('receipt'), null);
  for (const lang of ['', 'en/'])
    for (const id of run('schoolIds')) {
      go(lang + id);
      for (const key of run('schools[page].options')) {
        change('#offer', key);
        if (run('officeOnly(selectedOffer)')) {
          click('.fixedbuy button');
          assert.equal(run('basket.length'),0);
          assert(w.location.hash.endsWith('interest/'+id));
          go(lang+id);
          continue;
        }
        change('#slot', '1');
        click('.fixedbuy button');
        const billed=key==='coastBoat'?'coast':key;
        assert.equal(run('basket[0].k'), billed);
        assert.equal(run('basket[0].n'), 1);
        assert.equal(run('total()'), run('price("'+billed+'")'));
        action('remove:0');
        go(lang+id);
      }
    }
  go('en/aid');
  change('#offer', 'double');
  click('.fixedbuy button');
  assert.equal(run('total()'), 14000);
  go('beach');
  click('.fixedbuy button');
  assert.equal(run('total()'), 48000);
  change('[data-change="k:1"]', 'full');
  assert(run('clashes()'));
  assert($('#enrol button:not([type])').disabled);
  go('books');
  action('bookLang:both');
  action('book:0');
  assert.equal(run('quickOrder.amount'), 1027);
  action('close');
  go('search');
  change('#query', 'ναυαγοσωστης');
  assert($('.linkrows a'));
  assert.equal(doc.querySelectorAll('link[rel=manifest]').length, 0);
  assert(!html.includes('localStorage.') && !html.includes('sessionStorage.'));
  assert.deepEqual(errors, []);
  console.log('PASS metadata, links, forms, payment states, all packages, controls');
}
test()
  .catch((e) => {
    console.error(e.stack || e);
    process.exitCode = 1;
  })
  .finally(() => w.close());
