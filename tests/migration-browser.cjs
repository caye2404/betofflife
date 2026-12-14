const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdtempSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const flags = (n) => Array.from({ length: n }, (_, i) => i === 0);
const sample = {
  'volver-v01': JSON.stringify({
    reason: 'example',
    budget: { income: 3, essentials: 2, obligations: 1 },
    checks: [0],
  }),
  'volver-global-v1': JSON.stringify({
    lang: 'es',
    country: '',
    last: '',
    count: 5,
  }),
  'betofflife-recovery-v1': JSON.stringify({
    checks: flags(4),
    action: '',
    person: '',
    journal: [
      { text: 'private-synthetic', mood: 1, date: '2026-02-02T00:00:00Z' },
    ],
  }),
  'betofflife-academy-v1': JSON.stringify({
    lang: 'pt',
    done: flags(12),
    notes: Array(12).fill(''),
  }),
  'betofflife-ui-lang': 'pt',
  'betofflife-shield-v1': JSON.stringify(flags(6)),
  'betofflife-journey-v1': JSON.stringify({
    done: flags(90),
    selected: 4,
    notes: { 0: 'private-synthetic' },
  }),
};
const snapshot = (page) => page.evaluate(() => ({ ...localStorage }));
async function migrate(browser, source, target, lang) {
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 720 },
    serviceWorkers: 'block',
  });
  ctx.setDefaultTimeout(5000);
  const old = await ctx.newPage(),
    next = await ctx.newPage();
  const logs = [];
  for (const p of [old, next]) {
    p.on('console', (m) => logs.push(m.text()));
    p.on('pageerror', (e) => logs.push(e.message));
  }
  await old.goto(source + '/privacy?lang=' + lang);
  const original = {
    ...sample,
    other: 'excluded',
    'betofflife-push-token': 'excluded',
  };
  await old.evaluate((data) => Object.assign(localStorage, data), original);
  await next.goto(target + '/privacy?lang=' + lang);
  assert.deepEqual(await snapshot(next), {});
  const requests = [];
  ctx.on('request', (r) => requests.push(r.method()));
  await ctx.setOffline(true);
  old.once('dialog', (d) => d.accept());
  const [download] = await Promise.all([
    old.waitForEvent('download'),
    old.click('#localExport'),
  ]);
  const file = readFileSync(await download.path());
  assert.deepEqual(JSON.parse(file), { local: sample });
  const restore = async (p, buffer = file, answer = true) => {
    let asked = false;
    const confirm = (d) => {
      asked = true;
      return answer ? d.accept() : d.dismiss();
    };
    p.on('dialog', confirm);
    await p.setInputFiles('#restoreLocal', {
      name: 'personal.json',
      mimeType: 'application/json',
      buffer,
    });
    await p.waitForFunction(
      () => !document.querySelector('#restoreLocal').value,
    );
    p.off('dialog', confirm);
    return asked;
  };
  assert.equal(await restore(next, file, false), true);
  for (const change of [
    { 'betofflife-shield-v1': '[1]' },
    { other: 'no' },
    { 'volver-v01': '{"__proto__":{}}' },
  ]) {
    assert.equal(
      await restore(
        next,
        Buffer.from(JSON.stringify({ local: { ...sample, ...change } })),
      ),
      false,
    );
  }
  assert.deepEqual(await snapshot(next), {});
  const other = await ctx.newPage();
  await ctx.setOffline(false);
  await other.goto(target + '/privacy?lang=' + lang);
  await ctx.setOffline(true);
  requests.length = 0;
  const key = 'betofflife-journey-v1';
  await other.evaluate((k) => localStorage.setItem(k, 'existing'), key);
  await restore(other);
  assert.deepEqual(await snapshot(next), { [key]: 'existing' });
  // Simulate a matching record on the target. Keep a different UI language.
  await other.evaluate(
    ([k, v]) => {
      localStorage.setItem(k, v);
      localStorage.setItem('betofflife-ui-lang', 'en');
    },
    [key, sample[key]],
  );
  await next.evaluate(() => {
    const save = Storage.prototype.setItem;
    let writes = 0;
    Storage.prototype.setItem = function (...args) {
      if (++writes === 2) {
        Storage.prototype.setItem = save;
        throw new DOMException('', 'QuotaExceededError');
      }
      return save.apply(this, args);
    };
  });
  assert.ok(await restore(next));
  assert.equal(Object.keys(await snapshot(next)).length, 3);
  assert.match(await next.textContent('#result'), /incomplet/i);
  const expected = { ...sample, 'betofflife-ui-lang': 'en' };
  for (let i = 0; i < 2; i++) {
    assert.ok(await restore(next));
    assert.deepEqual(await snapshot(next), expected);
  }
  assert.deepEqual(await snapshot(old), original);
  assert.deepEqual(requests, []);
  assert.doesNotMatch(logs.join(' '), /private-synthetic/);
  await ctx.close();
  console.log(
    'Manual transfer, isolation, conflicts, quota retry and offline:',
    lang,
  );
}
(async () => {
  const { build } = await import('../infra/build.mjs'),
    { preview } = await import('../infra/preview.mjs');
  const dir = join(mkdtempSync(join(tmpdir(), 'bl-migration-')), 'public');
  build(dir);
  const servers = [preview(dir), preview(dir)];
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const origins = await Promise.all(
      servers.map(
        (s) =>
          new Promise((resolve) =>
            s.listen(0, '127.0.0.1', () =>
              resolve('http://127.0.0.1:' + s.address().port),
            ),
          ),
      ),
    );
    for (const lang of ['es', 'en', 'pt'])
      await migrate(browser, ...origins, lang);
  } finally {
    servers.forEach((s) => s.close());
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
