// Run only on an isolated local HTTPS deployment with disposable CLI-created staff.
// The fixture JSON is private, outside public_html and the git checkout.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const origin = 'https://127.0.0.1:34782';
const base = origin + '/ilumadmin/';
const fixtures = JSON.parse(fs.readFileSync(process.env.ENAK_ADMIN_FIXTURES, 'utf8'));
const id = Date.now().toString(36);
const screenshots = process.env.ENAK_ADMIN_SCREENSHOTS;
const php = process.env.ENAK_PHP || 'php';
const code = (secret) =>
  execFileSync(
    php,
    ['-r', 'require "vendor/autoload.php";echo OTPHP\\TOTP::createFromSecret(trim(fgets(STDIN)))->now();'],
    {
      cwd: path.resolve(__dirname, '../ilumadmin'),
      input: secret + '\n',
      encoding: 'utf8',
    },
  );
const post = async (p, data, csrf = true) => {
  const token = await p.locator('[name=csrf]').first().inputValue();
  return p.request.post(base, { form: { csrf: csrf ? token : 'invalid', ...data }, maxRedirects: 0 });
};
const get = async (p, route, status = 200) => {
  const r = await p.goto(base + route);
  assert.equal(r.status(), status, route);
};
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  if (screenshots) await p.screenshot({ path: path.join(screenshots, name + '.png') });
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name);
};
const ref = async (p, selector, field) =>
  new URL(await p.locator(selector).first().getAttribute('href'), base).searchParams.get(field);
async function test() {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const errors = [];
  try {
    async function staff(role) {
      const u = fixtures[role];
      const p = await b.newPage({ ignoreHTTPSErrors: true, viewport: { width: 1380, height: 940 } });
      p.setDefaultTimeout(10000);
      p.on('pageerror', (e) => errors.push(e.message));
      await get(p, '');
      if (role === 'super') {
        await shot(p, 'login');
        for (const file of [
          'core.php',
          'console.php',
          'console.sh',
          'composer.lock',
          'vendor/autoload.php',
          'config.example.json',
          'schema.php',
        ]) {
          assert.equal((await p.request.get(base + file)).status(), 403, file);
        }
        assert.equal((await post(p, { action: 'login' }, false)).status(), 403);
      }
      await p.fill('[name=email]', u.email);
      await p.fill('[name=password]', u.password);
      if ((Date.now() / 1000) % 30 > 28) await p.waitForTimeout(2100);
      await p.fill('[name=otp]', code(u.secret));
      await p.click('form .button');
      assert(await p.locator('nav').count(), role + ' authentication');
      const cookie = (await p.context().cookies()).find((c) => c.name === '__Host-ENAKadmin');
      assert(cookie?.httpOnly && cookie.secure && cookie.sameSite === 'Strict');
      return p;
    }
    const superUser = await staff('super');
    const office = await staff('office');
    const trainer = await staff('instructor');
    const other = await staff('second');
    const director = await staff('director');
    const save = async (p, body, expected = 303) => {
      const r = await post(p, body);
      assert.equal(r.status(), expected, body.action);
      return new URL(r.headers().location || base, base).searchParams;
    };
    await get(office, '?p=classes');
    const instructor = await office
      .locator('select[name=trainer] option')
      .evaluateAll((opts, name) => opts.find((o) => o.textContent === name)?.value, fixtures.instructor.name);
    assert(instructor);
    const classId = (
      await save(office, {
        action: 'course',
        trainer: instructor,
        track: 'beach',
        name: 'Ακτή ' + id,
        capacity: '2',
      })
    ).get('class');
    await save(office, { action: 'lesson', class: classId, place: 'Ακτή', date: '2025-01-15T10:00' });
    await get(office, '?p=classes&class=' + classId);
    const lesson = await ref(office, 'td a[href*="lesson="]', 'lesson');
    await save(office, {
      action: 'lead',
      track: 'beach',
      name: 'Μαθητής δοκιμής',
      contact: id + '@example.invalid',
    });
    await get(office, '?p=leads');
    const lead = await ref(office, 'td a[href*="lead="]', 'lead');
    const student = (
      await save(office, {
        action: 'student',
        lead,
        revision: '1',
        name: 'Μαθητής δοκιμής',
        email: id + '@example.invalid',
        class: classId,
      })
    ).get('student');
    await get(office, '?p=students&student=' + student);
    const enrolment = await office.locator('input[name=id]').first().inputValue();
    const access = { action: 'access', student, id: enrolment, revision: '1', allow: '1' };
    await save(office, access);
    await save(office, access, 422);
    const receipt = { action: 'receipt', enrolment, amount: '341,20', reference: id, confirmed: 'yes' };
    await save(office, receipt);
    await save(office, receipt, 409);
    await get(trainer, '?p=students', 403);
    await get(trainer, '?p=sales', 403);
    await get(trainer, '?p=attendance&lesson=' + lesson);
    const marks = { action: 'marks', lesson, revision: '1', ['mark[' + student + ']']: 'present' };
    await save(other, marks, 403);
    await get(other, '?p=attendance&lesson=' + lesson, 403);
    await save(trainer, receipt, 403);
    await save(trainer, { action: 'module', module: 'leads', enabled: '0' }, 403);
    await trainer.setViewportSize({ width: 390, height: 844 });
    await trainer.click('#present');
    await shot(trainer, 'attendance');
    await trainer.click('form:has([name=lesson]) .button');
    await trainer.waitForSelector('[role=status]');
    assert(await trainer.isChecked('fieldset input[value=present]'));
    await save(trainer, marks, 422);
    await get(office, '?p=students&student=' + student);
    assert((await office.locator('main').innerText()).includes('Παρών'));
    await save(office, { action: 'staff', id: '1', active: '0', revision: '1' }, 403);
    await get(director, '?p=features', 403);
    await get(director, '?p=team');
    await save(director, { action: 'staff', id: '1', active: '0', revision: '1' }, 403);
    await save(superUser, { action: 'module', module: 'leads', enabled: '0' });
    try {
      await save(office, { action: 'lead' }, 403);
      await get(office, '?p=leads', 403);
    } finally {
      await save(superUser, { action: 'module', module: 'leads', enabled: '1' });
    }
    for (const [width, height] of [
      [1440, 940],
      [768, 980],
      [390, 844],
      [320, 568],
    ]) {
      await superUser.setViewportSize({ width, height });
      for (const page of [
        'home',
        'leads',
        'students',
        'classes',
        'attendance',
        'sales',
        'team',
        'features',
        'audit',
      ]) {
        await get(superUser, '?p=' + page);
        await shot(superUser, page + width);
      }
    }
    await save(superUser, { action: 'logout' });
    await get(superUser, '?p=team');
    assert.equal(await superUser.locator('input[name=otp]').count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      'PASS HTTPS, 2FA, CSRF, role and class scope, conversion, enrolment, approvals, attendance, stale edits, receipt uniqueness, feature gates, 36 responsive page checks and logout',
    );
  } finally {
    await b.close();
  }
}
test().catch((err) => {
  console.error(
    err.message,
    err.stack
      .split('\n')
      .filter((l) => l.includes('admin.cjs'))
      .slice(-3),
  );
  process.exitCode = 1;
});
