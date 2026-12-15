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
const rollback = '71a16fb3f36de8854444d6615eb63708c09e5e90';
function historical(revision) {
  const read = (name) =>
    require('node:child_process').execFileSync(
      'git',
      ['show', revision + ':' + name],
      { cwd: root },
    );
  const script = read('sw.js');
  const version = new Map([['sw.js', script]]);
  for (const [, name] of script.toString().matchAll(/'\.\/([\w.-]+)'/g)) {
    assert.ok(files.has(name), 'Missing stable asset ' + name);
    version.set(name, read(name));
  }
  return version;
}
const replay = process.argv.includes('--from-stable');
if (replay) previous = historical(stable);
function selectRecovery(version) {
  assert.ok(
    version.get('journal.js')?.includes('bl-journal-1') &&
      version.get('recovery.js')?.includes('BetOffLifeJournal') &&
      version.get('advanced.html')?.includes('BetOffLifeJournal'),
    'Incompatible journal reader',
  );
  previous = version;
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
// Use the actual older JS, without an intervening cache. Tests the disk
// format across versions independently of the SW lifecycle check above.
async function checkRollback(browser, base) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  const key = 'betofflife-recovery-v1',
    phrase = 'synthetic rollback test only';
  const url = base + 'global.html?lang=es#journal';
  const read = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)).journal, key);
  const unlock = async () => {
    await p.fill('#journalPass', phrase);
    await p.click('#journal-unlock');
    await p.waitForSelector('#journalEditor');
    assert.ok(
      (await p.textContent('#journalEntries')).includes('synthetic-rollback'),
    );
  };
  await p.goto(url);
  await p.fill('#reflection', 'synthetic-rollback');
  await p.click('#saveJournal');
  await p.click('#journal-offer');
  await p.fill('#journalPass', phrase);
  await p.fill('#journalRepeat', phrase);
  await p.click('#journal-enable');
  await p.waitForSelector('#journal-unlock');
  const sealed = await read();
  assert.equal(sealed.format, 'bl-journal-1');
  assert.throws(
    () => selectRecovery(historical(stable)),
    /Incompatible journal/,
  );
  selectRecovery(historical(rollback));
  await p.reload();
  await unlock();
  await p.click('#appNav [data-route-view="plan"]');
  await p.fill('#safePerson', 'updated');
  await p.click('#savePlan');
  assert.equal(
    await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).person, key),
    'updated',
  );
  assert.deepEqual(await read(), sealed);
  previous = null;
  await p.goto(url);
  await p.reload();
  await unlock();
  assert.deepEqual(await read(), sealed);
  await ctx.close();
  console.log(
    'Encrypted journal recovered after plan edit on 71a16fb and forward upgrade',
  );
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port + prefix;
    await check(browser, base);
    if (replay) await checkRollback(browser, base);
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
