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
const mailPath = (email) => path.join(process.env.ENAK_TEST_MAIL, email);
const mailCode = (email) => fs.readFileSync(mailPath(email), 'utf8').trim();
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
  const cert = process.env.ENAK_TEST_CERT;
  const crypto = require('node:crypto');
  const pin =
    cert &&
    crypto
      .createHash('sha256')
      .update(
        new crypto.X509Certificate(fs.readFileSync(cert)).publicKey.export({ type: 'spki', format: 'der' }),
      )
      .digest('base64');
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: pin ? ['--ignore-certificate-errors-spki-list=' + pin] : [],
  });
  const errors = [];
  try {
    async function staff(role) {
      const u = fixtures[role];
      const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1380, height: 940 } });
      const p = await ctx.newPage();
      p.setDefaultTimeout(10000);
      p.on('pageerror', (e) => errors.push(e.message));
      await get(p, '');
      if (role === 'super') {
        await shot(p, 'login');
        for (const file of [
          'core.php',
          'auth.php',
          'portal.php',
          'screens.php',
          'wallet.php',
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
      assert.equal(await p.locator('[name=otp]').count(), 0);
      await p.fill('[name=email]', u.email);
      await p.fill('[name=password]', u.password);
      await p.click('form .button');
      await p.waitForSelector('[name=otp]');
      assert.equal(await p.locator('[name=password]').count(), 0);
      assert.equal(await p.locator('[name=remember]').count(), role === 'super' ? 0 : 1);
      assert.equal((await p.locator('h1').innerText()).includes('Authenticator'), role === 'super');
      if (role === 'super') {
        // Even a manually supplied checkbox must never enroll an owner device.
        await p
          .locator('form')
          .first()
          .evaluate((f) => {
            const field = document.createElement('input');
            field.type = 'hidden';
            field.name = 'remember';
            field.value = 'yes';
            f.appendChild(field);
          });
      }
      if (role === 'office') await p.check('[name=remember]');
      if ((Date.now() / 1000) % 30 > 28) await p.waitForTimeout(2100);
      await p.fill('[name=otp]', role === 'super' ? code(u.secret) : mailCode(u.email));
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
      name: 'Άννα Δοκιμή',
      contact: id + '@example.invalid',
    });
    await get(office, '?p=leads');
    const lead = await ref(office, 'td a[href*="lead="]', 'lead');
    const student = (
      await save(office, {
        action: 'student',
        lead,
        revision: '1',
        name: 'Άννα Δοκιμή',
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
    await trainer.fill('input[name^=score]', '94');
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
    // Real student sign-up against a private local mail sink. Never route tests to a public SMTP server.
    await get(office, '?p=students');
    const portal = origin + '/myenak/';
    const address = id + '@example.invalid';
    const pw = require('node:crypto').randomBytes(20).toString('hex');
    await save(office, {
      action: 'lesson',
      class: classId,
      place: 'Πισίνα · Διαδρομή 3',
      date: '2030-01-15T10:00',
    });
    const peer = (
      await save(office, {
        action: 'student',
        name: 'Άλλος μαθητής',
        email: 'peer' + address,
        class: classId,
      })
    ).get('student');
    await get(office, '?p=students&student=' + peer);
    const peerEnrolment = await office.locator('input[name=id]').first().inputValue();
    await save(office, { ...access, student: peer, id: peerEnrolment });
    await save(office, {
      action: 'award',
      student: peer,
      enrolment: peerEnrolment,
      title: 'Ιδιωτική κάρτα',
      issuer: 'ΕΝΑΚ',
      serial: 'other-' + id,
      issued: '2025-01-01',
    });
    await save(office, { ...receipt, enrolment: peerEnrolment, reference: 'private-' + id });
    await save(office, {
      action: 'resource',
      class: classId,
      title: 'Οδηγίες προπόνησης',
      body: 'Σημείο συνάντησης στην ακτή.',
    });
    await save(office, {
      action: 'award',
      student,
      enrolment,
      title: 'Ναυαγοσώστης ακτής',
      issuer: 'ΕΝΑΚ',
      serial: id,
      issued: '2025-01-01',
      expires: '2030-07-14',
    });
    await save(office, {
      ...receipt,
      amount: '24',
      reference: 'extras' + id,
      item: 'Εξοπλισμός',
      renew: '2029-01-12',
    });
    await save(office, { ...marks, revision: '2' }, 403);
    await get(office, '?p=students&student=' + student);
    await office.setInputFiles('[name=portrait]', path.resolve(__dirname, '../myenak/icon-192.png'));
    await office.click('form[enctype] button');
    await office.waitForSelector('img.portrait');
    const me = await office.context().newPage();
    me.setDefaultTimeout(7500);
    console.log('Student activation');
    await me.goto(portal);
    assert.equal(await me.locator('input[name=password]').count(), 1);
    await me.goto(portal + '?activate=1');
    await me.fill('[name=email]', address);
    await me.click('form .button');
    await me.waitForSelector('[name=new_password]');
    await me.fill('[name=new_password]', pw);
    await me.fill('[name=repeat]', pw);
    await me.fill('[name=otp]', mailCode(address));
    await me.check('[name=remember]');
    await me.click('form .button');
    await me.waitForSelector('nav.tabs');
    await get(office, '?p=students');
    assert(await office.locator('aside').count(), 'staff session survives');
    const here = async (page) => {
      const result = await me.goto(portal + '?p=' + page);
      assert.equal(result.status(), 200, page);
      return me.locator('main').innerText();
    };
    assert((await here('classes')).includes('94 / 100'));
    assert((await here('classes')).includes('Οδηγίες προπόνησης'));
    assert((await here('cards')).includes(id));
    assert(!(await me.locator('main').innerText()).includes('other-' + id));
    await here('profile');
    const forged = await me.request.post(portal, {
      form: {
        csrf: await me.locator('[name=csrf]').first().inputValue(),
        action: 'access',
        student: peer,
        id: peerEnrolment,
      },
    });
    assert.equal(forged.status(), 403);
    await here('cards');
    assert(await me.locator('img.portrait').count());
    assert((await here('payments')).includes('Εξοπλισμός'));
    assert((await here('payments')).includes('365,20'));
    assert((await here('home')).includes('Ανανεώσεις'));
    await here('messages');
    await me.fill('[name=body]', 'Ερώτηση ' + id);
    await me.click('form .button');
    await me.waitForSelector('.message.mine');
    await get(office, '?p=inbox&student=' + student);
    assert((await office.locator('.thread').innerText()).includes(id));
    await office.fill('textarea', 'Απάντηση ' + id);
    await office.click('form:has(textarea) .button');
    assert((await here('messages')).includes('Απάντηση ' + id));
    console.log('Checking service workers');
    const registration = async (p) =>
      p.evaluate(async () =>
        Promise.race([
          navigator.serviceWorker.ready.then((r) => r.scope),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Worker not installed')), 4000)),
        ]),
      );
    assert.equal(await registration(me), portal);
    assert.equal(await registration(office), base);
    for (const root of [portal, base]) {
      const manifest = await (await me.request.get(root + 'app.webmanifest')).json();
      assert.equal(manifest.id, manifest.scope);
      assert.equal(new URL(manifest.start_url, root).href, root);
      assert.equal(manifest.display, 'standalone');
      for (const icon of manifest.icons) assert.equal((await me.request.get(root + icon.src)).status(), 200);
    }
    const site = await office.context().newPage();
    await site.route('https://enak.gr/**', (r) => r.abort());
    await site.goto(origin + '/');
    assert.equal(await site.locator('link[rel=manifest]').count(), 0);
    assert.equal(await site.locator('header .account-link').first().getAttribute('href'), '/myenak/');
    assert.equal(await site.evaluate(() => navigator.serviceWorker.controller), null);
    await site.goto(origin + '/#/login');
    await site.waitForURL(portal, { timeout: 6000 });
    await site.close();
    const cached = await me.evaluate(async () => {
      const all = await Promise.all(
        (await caches.keys()).map(async (key) => (await caches.open(key)).keys()),
      );
      return all.flat().map((r) => new URL(r.url).pathname);
    });
    assert(cached.length >= 10 && cached.every((k) => /\.(webmanifest|css|js|png)$/.test(k)));
    for (const [width, height] of [
      [1440, 940],
      [768, 980],
      [390, 844],
      [320, 568],
      [844, 390],
    ]) {
      await me.setViewportSize({ width, height });
      for (const page of ['home', 'classes', 'cards', 'payments', 'messages', 'profile']) {
        await here(page);
        await shot(me, 'my-' + page + width);
      }
    }
    await me.context().setOffline(true);
    try {
      const offline = await me.goto(portal + '?p=cards');
      assert.equal(offline.status(), 503);
      assert((await me.locator('main').innerText()).includes('εκτός σύνδεσης'));
      assert(!(await me.locator('main').innerText()).includes(id));
    } finally {
      await me.context().setOffline(false);
    }
    await here('profile');
    await me.click('form:has(input[value=logout]) button');
    const enter = async (p, email, password) => {
      await p.fill('[name=email]', email);
      await p.fill('[name=password]', password);
      await p.click('form .button');
    };
    fs.unlinkSync(mailPath(address));
    await enter(me, address, pw);
    await me.waitForSelector('nav.tabs');
    assert(!fs.existsSync(mailPath(address)), 'no mail for trusted student');
    await here('profile');
    await me.click('form:has(input[value=forget]) button');
    await me.waitForSelector('[role=status]');
    await me.click('form:has(input[value=logout]) button');
    await enter(me, address, pw);
    await me.waitForSelector('[name=otp]');
    assert(fs.existsSync(mailPath(address)));
    const wrongCode = mailCode(address) === '000000' ? '111111' : '000000';
    await me.fill('[name=otp]', wrongCode);
    await me.click('form .button');
    assert(await me.locator('[role=alert]').count());
    await me.fill('[name=otp]', mailCode(address));
    await me.click('form .button');
    await me.waitForSelector('nav.tabs');
    await save(office, { ...access, allow: '0', revision: '2' });
    assert.equal((await me.goto(portal + '?p=cards')).status(), 403);
    await save(office, { action: 'logout' });
    await get(office, '');
    fs.unlinkSync(mailPath(fixtures.office.email));
    await enter(office, fixtures.office.email, fixtures.office.password);
    await office.waitForSelector('aside');
    assert(!fs.existsSync(mailPath(fixtures.office.email)), 'trusted staff skips email');
    const fresh = await b.newPage({ ignoreHTTPSErrors: true });
    await get(fresh, '');
    await enter(fresh, fixtures.office.email, fixtures.office.password);
    await fresh.waitForSelector('input[name=otp]');
    assert(fs.existsSync(mailPath(fixtures.office.email)), 'new device requires OTP');
    const wrongStaffCode = mailCode(fixtures.office.email) === '000000' ? '111111' : '000000';
    for (let attempt = 0; attempt < 5; attempt++) {
      await fresh.fill('input[name=otp]', wrongStaffCode);
      await fresh.click('form .button');
    }
    assert.equal(await fresh.locator('input[name=otp]').count(), 0);
    assert.equal(await fresh.locator('input[name=password]').count(), 1);
    await fresh.close();
    console.log(
      'PASS independent PWAs, email codes, trust and revocation, student access, grade, photo, award, materials, purchases, messages and 30 portal viewport checks',
    );
    await get(superUser, '?p=security');
    assert.equal(await superUser.locator('form:has(input[value=forget])').count(), 0);
    assert(!(await superUser.context().cookies()).some((c) => c.name === '__Host-ENAKDevice'));
    await save(superUser, { action: 'logout' });
    await get(superUser, '?p=team');
    assert.equal(await superUser.locator('input[name=otp]').count(), 0);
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
