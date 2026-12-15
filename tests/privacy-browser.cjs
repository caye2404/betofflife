const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const root = path.resolve(__dirname, '..'),
  journey = 'betofflife-journey-v1',
  secret = 'never-upload-note';
async function check(browser, lang, connected) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 760 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const logs = [],
    calls = [];
  page.on('dialog', (d) => d.accept());
  page.on('console', (e) => logs.push(e.text()));
  page.on('pageerror', (e) => logs.push(e.message));
  let blocked = '',
    oauth = '';
  let consent = false,
    logged = false;
  await page.route('**/*', async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (url.pathname.startsWith('/api/account/')) {
      const action = url.pathname.split('/').pop(),
        body = request.postDataJSON();
      calls.push({ action, body });
      assert.equal(url.search, '');
      assert.equal(request.method(), 'POST');
      assert.ok(!JSON.stringify(body).includes(secret));
      if (blocked === action) return route.abort('internetdisconnected');
      if (action === 'google')
        return route.fulfill({ json: { ok: true, url: oauth } });
      if (action === 'login') logged = true;
      if (action === 'logout') logged = false;
      if (action === 'consent') consent = body.enabled;
      if (!logged && action === 'status')
        return route.fulfill({ status: 401, json: { ok: false } });
      return route.fulfill({
        json: {
          ok: true,
          binding: 'test',
          email: 'test@example.org',
          expires: Date.now() + 60000,
          consent,
          steps: [2, 3],
        },
      });
    }
    const file = path.join(root, path.basename(url.pathname));
    if (!fs.existsSync(file)) return route.abort();
    if (connected && file.endsWith('privacy.html'))
      return route.fulfill({
        contentType: 'text/html',
        body: fs
          .readFileSync(file, 'utf8')
          .replace(
            'data-accounts="off"',
            'data-accounts="aaaaaaaaaaaaaaaaaaaa"',
          ),
      });
    return route.fulfill({ path: file });
  });
  await page.goto('https://bl.test/privacy.html?lang=' + lang);
  assert.equal(
    await page.locator('h1').textContent(),
    { es: 'Mi privacidad', en: 'My privacy', pt: 'Minha privacidade' }[lang],
  );
  await page.evaluate(
    ([key, secret]) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          done: Array.from({ length: 90 }, (_, i) => i === 0),
          selected: 8,
          notes: { 0: secret },
        }),
      );
      localStorage.setItem('betofflife-push-token-v1', 'never-export-token');
      localStorage.setItem('other-project', 'unrelated');
    },
    [journey, secret],
  );
  if (connected) {
    const trusted =
      'https://aaaaaaaaaaaaaaaaaaaa.supabase.co/auth/v1/authorize?provider=google&code_challenge=' +
      'a'.repeat(43) +
      '&code_challenge_method=s256&redirect_to=' +
      encodeURIComponent('https://bl.test/api/account/callback');
    for (const bad of [
      trusted + '&redirect_to=https://example.invalid',
      trusted + '#extra',
      trusted.replace('s256', 'plain'),
      trusted + '&scopes=extra',
      trusted.replace('https://', 'https://user@'),
    ]) {
      oauth = bad;
      await page.click('#google');
      await page.waitForSelector('#google:enabled');
      assert.equal(page.url(), 'https://bl.test/privacy.html?lang=' + lang);
    }
    await page.fill('#email', 'test@example.org');
    await page.fill('#password', 'test-password');
    await page.click('#login');
    await page.waitForSelector('#consent:enabled');
    assert.equal(await page.isDisabled('#sync'), true);
    await page.click('#consent');
    await page.waitForSelector('#sync:enabled');
    assert.equal(calls.filter((x) => x.action === 'sync').length, 0);
    await page.click('#sync');
    await page.waitForSelector('#sync:enabled');
    assert.deepEqual(calls.find((x) => x.action === 'sync').body.steps, [1]);
    await page.click('#restore');
    await page.waitForSelector('#restore:enabled');
    await page.locator('#signedIn summary').click();
    assert.match(
      await page.locator('[data-msg="proofLabel"]').textContent(),
      /D-/,
    );
    assert.equal(await page.getAttribute('#proof', 'maxlength'), '18');
    await page.click('#challenge');
    await page.waitForSelector('#challenge:enabled');
    assert.equal(calls.find((x) => x.action === 'challenge').body.lang, lang);
    await page.fill('#proof', 'D-fixture');
    blocked = 'logout';
    await page.click('#logout');
    await page.waitForSelector('#logout:enabled');
    assert.ok(
      (await page.textContent('#result')).includes(
        { es: 'sesión', en: 'session', pt: 'sessão' }[lang],
      ),
    );
    assert.equal(await page.inputValue('#proof'), '');
    blocked = '';
    await page.click('#logout');
    assert.equal(await page.inputValue('#proof'), '');
    await page.waitForSelector('#login:enabled');
    assert.equal(await page.textContent('#identity'), '');
  } else {
    assert.equal(await page.isVisible('#signedOut'), false);
    const download = page.waitForEvent('download');
    await page.click('#localExport');
    const file = fs.readFileSync(await (await download).path(), 'utf8');
    assert.match(file, /never-upload-note/);
    assert.doesNotMatch(file, /never-export-token|unrelated/);
    for (let i = 0; i < 2; i++)
      await page.setInputFiles('#import', {
        name: 'file.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          JSON.stringify({ format: 'steps-v1', steps: [2, 2, 3] }),
        ),
      });
    await page.waitForFunction(() => !document.querySelector('#import').value);
    assert.equal(calls.length, 0);
  }
  const data = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    journey,
  );
  assert.equal(data.done.filter(Boolean).length, 3);
  assert.equal(data.selected, 8);
  assert.equal(data.notes[0], secret);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.equal(
    await page
      .locator('input:not([type=hidden])')
      .evaluateAll((inputs) => inputs.every((i) => i.labels.length)),
    true,
  );
  assert.doesNotMatch(
    logs.join(' '),
    /never-upload-note|test-password|test@example|violates|Uncaught/,
  );
  await context.close();
  console.log(
    lang,
    connected ? 'simulated consent and restore' : 'anonymous export and import',
    'passed',
  );
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const lang of ['es', 'en', 'pt'])
      for (const connected of [false, true])
        await check(browser, lang, connected);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
