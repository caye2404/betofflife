const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
(async () => {
  const { build } = await import('../infra/build.mjs');
  const { preview } = await import('../infra/preview.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-origin-'));
  const site = path.join(dir, 'public'),
    lab = path.join(dir, 'lab');
  const { files, version } = build(site);
  assert.throws(() => build(site));
  assert.throws(() =>
    build(path.join(dir, 'bad'), { push: 'https://example.org/' }),
  );
  const profile = build(lab, {
    project: 'a'.repeat(20),
    push: 'https://test.example.workers.dev',
    sponsor: true,
  });
  assert.notEqual(profile.version, version);
  assert.ok(
    !files.some((f) => /env|server|sql|account|test|node_modules/.test(f)),
  );
  const get = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
  assert.match(get(site, 'privacy.html'), /data-accounts="off"/);
  assert.match(get(site, 'push-config.js'), /PUSH_URL=null/);
  assert.doesNotMatch(get(site, 'install.html'), /github.com\/sponsors/);
  assert.match(get(lab, 'install.html'), /github.com\/sponsors\/caye2404/);
  assert.match(
    get(lab, '_headers'),
    /connect-src 'self' https:\/\/test.example.workers.dev/,
  );
  const server = preview(site);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 760 },
    });
    const page = await ctx.newPage(),
      errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (/Content Security Policy|Refused to execute/i.test(m.text()))
        errors.push(m.text().slice(0, 180));
    });
    const res = await page.goto(base);
    assert.match(
      res.headers()['content-security-policy'],
      /script-src 'self';/,
    );
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
    });
    const pages = files.filter((f) => f.endsWith('.html') && f !== '404.html');
    for (const name of pages) {
      const response = await page.goto(base + name + '?lang=pt');
      assert.ok(response.ok(), name);
      assert.ok(!page.url().includes('.html'), name);
      if (name === 'advanced.html') {
        await page.click('[data-page="settings"]');
        assert.ok(await page.isVisible('#settings'));
      }
      if (name === 'privacy.html')
        assert.equal(await page.isVisible('#signedOut'), false);
    }
    assert.equal((await fetch(base + 'api/account/status')).status, 404);
    assert.equal((await fetch(base + 'account/start.mjs')).status, 404);
    await ctx.setOffline(true);
    for (const name of pages) {
      const response = await page.goto(
        base + (name === 'index.html' ? '' : name.slice(0, -5)) + '?lang=en',
      );
      assert.ok(response.ok(), name);
      if (name !== 'advanced.html')
        assert.equal(
          await page.locator('html').getAttribute('lang'),
          'en',
          name,
        );
    }
    assert.ok((await page.goto(base + 'privacy.html?lang=pt')).ok());
    assert.equal(await page.locator('h1').textContent(), 'Minha privacidade');
    assert.deepEqual(errors, []);
    console.log(
      'Isolated build, CSP and clean URLs online/offline:',
      pages.length,
      'pages',
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
