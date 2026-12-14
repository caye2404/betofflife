// GitHub Pages subdirectory rehearsal. Serve only the public shell inventory.
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const root = join(__dirname, '..');
const prefix = '/betofflife/';
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const files = new Set([
  'sw.js',
  ...Array.from(sw.matchAll(/'\.\/([\w.-]+)'/g), (m) => m[1]),
]);
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = url.pathname.slice(prefix.length) || 'index.html';
  if (!url.pathname.startsWith(prefix) || !files.has(file)) {
    res.writeHead(404);
    return res.end();
  }
  const types = {
    js: 'application/javascript',
    html: 'text/html;charset=utf-8',
    css: 'text/css',
    png: 'image/png',
    svg: 'image/svg+xml',
    webmanifest: 'application/manifest+json',
  };
  res.setHeader('content-type', types[file.split('.').pop()] || 'text/plain');
  res.end(readFileSync(join(root, file)));
});
async function check(browser, base) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 760 },
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript(() => {
    Object.hasOwn = undefined;
    Element.prototype.replaceChildren = undefined;
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [],
    api = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url().includes('/api/') || r.method() !== 'GET') api.push(r.method());
  });
  await page.goto(base);
  const data = {
    'betofflife-journey-v1': JSON.stringify({
      selected: 1,
      done: Array(90).fill(true),
      notes: { 0: 'synthetic-only' },
    }),
    'other-project': 'sentinel',
  };
  await page.evaluate(async (values) => {
    Object.assign(localStorage, values);
    await caches.open('other-project');
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
  }, data);
  await page.reload();
  assert.equal(
    await page.evaluate(() => navigator.serviceWorker.controller !== null),
    true,
  );
  await context.setOffline(true);
  for (const lang of ['es', 'en', 'pt']) {
    const open = async (name) => {
      const r = await page.goto(base + name + '.html?lang=' + lang);
      assert.ok(r.ok(), name);
      assert.equal(await page.locator('html').getAttribute('lang'), lang, name);
      assert.ok(await page.locator('#bl-shell summary').isVisible(), name);
    };
    await open('index');
    await page.locator('.quiet-primary').click();
    assert.equal(new URL(page.url()).pathname, prefix + 'care.html');
    assert.equal(await page.locator('#steps li').count(), 4);
    assert.ok(await page.isVisible('#support'));
    await open('after');
    assert.ok(await page.isVisible('#sos'));
    assert.equal(await page.locator('#checks input').count(), 3);
    await page.locator('#bl-shell summary').click();
    await page.locator('#bl-shell a[href^="privacy.html"]').click();
    assert.equal(new URL(page.url()).pathname, prefix + 'privacy.html');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.ok((await page.textContent('#localExport')).trim());
    assert.ok(await page.isHidden('#signedOut'));
    await page.locator('#alerts').click();
    assert.equal(new URL(page.url()).pathname, prefix + 'reminders.html');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.ok(await page.isVisible('#pushPending'));
    assert.ok(await page.isHidden('#pushControls'));
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(api, []);
  assert.equal(
    await page.evaluate(
      async (values) =>
        Object.keys(values).every(
          (k) => localStorage.getItem(k) === values[k],
        ) && (await caches.has('other-project')),
      data,
    ),
    true,
  );
  await context.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    await check(browser, 'http://127.0.0.1:' + server.address().port + prefix);
    console.log(
      'ES/EN/PT offline mobile help, after, privacy and reminders at /betofflife/ without Object.hasOwn or replaceChildren passed',
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
