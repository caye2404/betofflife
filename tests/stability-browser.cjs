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
// Optional replay of the exact public version that repaired the blank pages.
const stable = '8b3537838dadd8458498cc87164539ab2112d8b0';
let previous = null;
if (process.argv.includes('--from-stable')) {
  const read = (name) =>
    require('node:child_process').execFileSync(
      'git',
      ['show', stable + ':' + name],
      { cwd: root },
    );
  const script = read('sw.js');
  previous = new Map([['sw.js', script]]);
  for (const [, name] of script.toString().matchAll(/'\.\/([\w.-]+)'/g)) {
    assert.ok(files.has(name), 'Missing stable asset ' + name);
    previous.set(name, read(name));
  }
}
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/observer') {
    res.setHeader('Content-Type', 'text/html');
    return res.end('<!doctype html><title>Lifecycle</title>');
  }
  const file = url.pathname.slice(prefix.length) || 'index.html';
  if (!url.pathname.startsWith(prefix) || !(previous || files).has(file)) {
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
  res.setHeader('Cache-Control', 'no-cache');
  res.end(previous ? previous.get(file) : readFileSync(join(root, file)));
});
async function check(browser, base) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 760 },
    isMobile: true,
    hasTouch: true,
  });
  let page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [],
    api = [];
  function watch(page) {
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (r.url().includes('/api/') || r.method() !== 'GET')
        api.push(r.method());
    });
  }
  watch(page);
  await page.goto(base);
  const data = {
    'betofflife-journey-v1': JSON.stringify({
      selected: 1,
      done: Array(90).fill(true),
      notes: { 0: 'synthetic-only' },
    }),
    'betofflife-recovery-v1': JSON.stringify({
      checks: [false, false, true, false],
      person: '',
      action: '',
      journal: [
        { date: '2026-01-01T00:00:00Z', mood: 1, text: 'history-synthetic' },
      ],
    }),
    'volver-v01': JSON.stringify({
      journal: [
        {
          date: '2026-01-02T00:00:00Z',
          mood: 'Bien',
          note: 'legacy-synthetic',
        },
      ],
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
  if (previous) {
    const former = previous
      .get('sw.js')
      .toString()
      .match(/const CACHE='([^']+)'/)[1];
    const latest = sw.match(/const CACHE='([^']+)'/)[1];
    assert.notEqual(latest, former);
    assert.ok(await page.evaluate((k) => caches.has(k), former));
    previous = null;
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    const observe = await context.newPage();
    // Same origin, outside the SW scope. Observe activation without
    // immediately creating another controlled client on the old version.
    await observe.goto(new URL('/observer', base).href);
    async function until(predicate) {
      const deadline = Date.now() + 15000;
      while (Date.now() < deadline) {
        if (await predicate()) return;
        await new Promise((r) => setTimeout(r, 80));
      }
      throw Error('Worker lifecycle transition timed out');
    }
    await until(() =>
      page.evaluate(
        async () =>
          (await navigator.serviceWorker.ready).waiting?.state === 'installed',
      ),
    );
    await page.close();
    await until(() =>
      observe.evaluate(
        async ([oldKey, newKey]) =>
          (await caches.has(newKey)) && !(await caches.has(oldKey)),
        [former, latest],
      ),
    );
    await observe.close();
    page = await context.newPage();
    page.setDefaultTimeout(10000);
    watch(page);
    await page.goto(base);
    assert.ok(
      await page.evaluate(
        async () =>
          navigator.serviceWorker.controller?.state === 'activated' &&
          !(await navigator.serviceWorker.ready).waiting,
      ),
    );
    console.log('Upgraded #23 service worker after closing its last client');
  }
  await context.addInitScript(() => {
    Object.hasOwn = undefined;
    Element.prototype.replaceChildren = undefined;
  });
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
    await page.waitForLoadState('load');
    assert.equal(new URL(page.url()).pathname, prefix + 'care.html');
    assert.equal(await page.locator('#steps li').count(), 4);
    assert.ok(await page.isVisible('#support'));
    await open('global');
    await page.locator('#appNav [data-route-view="journal"]').click();
    assert.ok(
      (await page.textContent('#journalEntries')).includes('history-synthetic'),
    );
    assert.ok(await page.isVisible('#journal-offer'));
    await open('after');
    assert.ok(await page.isVisible('#sos'));
    assert.equal(await page.locator('#checks input').count(), 3);
    await page.locator('#bl-shell summary').click();
    await page.waitForLoadState('load');
    await page.locator('#bl-shell a[href^="privacy.html"]').click();
    await page.waitForLoadState('load');
    assert.equal(new URL(page.url()).pathname, prefix + 'privacy.html');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.ok((await page.textContent('#localExport')).trim());
    assert.ok(await page.isHidden('#signedOut'));
    await page.locator('#alerts').click();
    await page.waitForLoadState('load');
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
