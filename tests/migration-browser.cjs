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
  const pass = 'synthetic backup phrase 27';
  for (const page of [old, next]) {
    await page.click('#secureBackup summary');
    assert.ok((await page.textContent('#protectExport')).trim());
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await old.fill('#backupPass', pass);
  await old.fill('#backupRepeat', pass);
  old.once('dialog', (d) => d.accept());
  const [encrypted] = await Promise.all([
    old.waitForEvent('download'),
    old.click('#protectExport'),
  ]);
  const locked = readFileSync(await encrypted.path());
  assert.equal(await old.inputValue('#backupPass'), '');
  assert.equal(await old.inputValue('#backupRepeat'), '');
  assert.doesNotMatch(
    locked.toString(),
    /private-synthetic|excluded|synthetic backup|journey/,
  );
  const modified = JSON.parse(locked);
  assert.equal(modified.format, 'bl-backup-1');
  const ciphertext = modified.payload.box;
  modified.payload.box =
    (ciphertext[0] === 'A' ? 'B' : 'A') + ciphertext.slice(1);
  async function reopen(buffer, phrase, answer) {
    let asked = false;
    const dialog = (d) => {
      asked = true;
      return answer ? d.accept() : d.dismiss();
    };
    next.on('dialog', dialog);
    await next.fill('#backupPass', phrase);
    await next.setInputFiles('#protectFile', {
      name: 'locked.json',
      mimeType: 'application/json',
      buffer,
    });
    await next.click('#protectRestore');
    await next.waitForFunction(
      () => !document.querySelector('#protectRestore').disabled,
    );
    next.off('dialog', dialog);
    assert.equal(await next.inputValue('#backupPass'), '');
    return asked;
  }
  assert.equal(await reopen(locked, pass + 'wrong', true), false);
  assert.equal(
    await reopen(Buffer.from(JSON.stringify(modified)), pass, true),
    false,
  );
  assert.equal(await reopen(file, pass, true), false);
  assert.equal(await reopen(locked, pass, false), true);
  assert.deepEqual(await snapshot(next), {});
  assert.deepEqual(requests, []);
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
  assert.ok(await reopen(locked, pass, true));
  assert.deepEqual(await snapshot(next), { [key]: 'existing' });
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
  assert.ok(await reopen(locked, pass, true));
  assert.equal(Object.keys(await snapshot(next)).length, 3);
  assert.match(await next.textContent('#result'), /incomplet/i);
  const expected = { ...sample, 'betofflife-ui-lang': 'en' };
  for (let i = 0; i < 2; i++) {
    assert.ok(i ? await restore(next) : await reopen(locked, pass, true));
    assert.deepEqual(await snapshot(next), expected);
  }
  assert.deepEqual(await snapshot(old), original);
  assert.deepEqual(requests, []);
  assert.doesNotMatch(logs.join(' '), /private-synthetic|synthetic backup/);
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
