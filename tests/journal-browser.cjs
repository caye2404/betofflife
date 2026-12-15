'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdtempSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const phrase = 'rain fern stone orchard synthetic';
const marker = 'private-synthetic-<em>text</em>';
const key = 'betofflife-recovery-v1',
  legacy = 'volver-v01';
const read = (p, id) => p.evaluate((k) => localStorage.getItem(k), id);
const set = (p, id, raw) =>
  p.evaluate(([k, v]) => localStorage.setItem(k, v), [id, raw]);
const wait = (p) =>
  p.waitForFunction(() => !document.getElementById('journal-unlock').disabled);
async function unlock(p, value = phrase) {
  await p.fill('#journalPass', value);
  await p.click('#journal-unlock');
  await wait(p);
}
async function enable(p) {
  await p.click('#journal-offer');
  await p.fill('#journalPass', phrase);
  await p.fill('#journalRepeat', phrase);
  await p.click('#journal-enable');
  await wait(p);
}
async function check(browser, base, lang, advanced = false) {
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 720 },
    reducedMotion: 'reduce',
  });
  ctx.setDefaultTimeout(15000);
  if (lang === 'pt' || advanced)
    await ctx.addInitScript(() => {
      Object.hasOwn = undefined;
      Element.prototype.replaceChildren = undefined;
    });
  const p = await ctx.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.text().includes(phrase) || m.text().includes('private-synthetic'))
      errors.push('log');
  });
  ctx.on('request', (req) => {
    if (
      req.method() !== 'GET' ||
      !req.url().startsWith(base) ||
      req.url().includes('private-synthetic')
    )
      errors.push('network');
  });
  const id = advanced ? legacy : key,
    page = base + (advanced ? 'advanced' : 'global?lang=' + lang + '#journal');
  const entry = {
    date: '2026-02-03T12:00:00Z',
    ...(advanced ? { note: marker, mood: 'Bien' } : { text: marker, mood: 2 }),
  };
  const sample = advanced
    ? { reason: 'keep', journal: [entry] }
    : {
        person: 'keep',
        action: '',
        checks: [false, false, false, true],
        journal: [entry],
      };
  const list = advanced ? '#journalList' : '#journalEntries';
  const visit = async () => {
    await p.goto(page);
    if (advanced) await p.click('nav [data-page="journal"]');
    else await p.selectOption('#language', lang);
  };
  await p.goto(base);
  await p.evaluate(async () => {
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
  });
  await set(p, id, JSON.stringify(sample));
  await visit();
  await ctx.setOffline(true);
  assert.ok((await p.textContent(list)).includes(marker));
  assert.equal(await p.locator(list + ' em').count(), 0);
  assert.equal(
    await p.textContent('#journal-offer'),
    {
      es: 'Proteger este diario',
      en: 'Protect this journal',
      pt: 'Proteger este diário',
    }[lang],
  );
  assert.ok((await p.locator('#journal-offer').boundingBox()).height >= 44);
  await p.evaluate(() => (document.documentElement.style.fontSize = '150%'));
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  if (!advanced && lang === 'es') {
    await p.evaluate(() => {
      const save = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'betofflife-recovery-v1')
          throw new DOMException('Full', 'QuotaExceededError');
        return save.call(this, k, v);
      };
    });
    await enable(p);
    assert.equal(await read(p, id), JSON.stringify(sample));
    await p.click('#journal-cancel');
    await p.reload();
  }
  await enable(p);
  await p.waitForSelector('#journal-unlock');
  const first = await read(p, id);
  assert.equal(JSON.parse(first)[advanced ? 'reason' : 'person'], 'keep');
  assert.ok(!first.includes('private-synthetic') && !first.includes(phrase));
  assert.equal(await p.textContent(list), '');
  assert.equal(await p.inputValue('#journalPass'), '');
  assert.equal(
    await p.evaluate(() =>
      [...Object.values(localStorage), ...Object.values(sessionStorage)].some(
        (x) => x.includes('private-synthetic'),
      ),
    ),
    false,
  );
  await p.reload();
  if (advanced) await p.click('nav [data-page="journal"]');
  await unlock(p, 'different synthetic phrase');
  assert.equal(await read(p, id), first);
  assert.ok(await p.isHidden('#journalEditor'));
  await unlock(p);
  assert.ok((await p.textContent(list)).includes(marker));
  await p.fill(advanced ? '#note' : '#reflection', 'private-synthetic-second');
  await p.click(advanced ? '#journalEditor button' : '#saveJournal');
  await wait(p);
  const second = await read(p, id);
  assert.notEqual(JSON.parse(second).journal.iv, JSON.parse(first).journal.iv);
  assert.ok(!second.includes('private-synthetic'));
  assert.ok((await p.textContent(list)).includes('private-synthetic-second'));
  await p.click('#journal-lock');
  assert.equal(await p.textContent(list), '');
  await unlock(p);
  if (!advanced) {
    await p.click('#fixedHelp');
    assert.ok(await p.isVisible('#startPause'));
    assert.equal(await p.textContent(list), '');
    await p.click('#appNav [data-route-view="plan"]');
    await p.fill('#safePerson', 'new');
    await p.click('#savePlan');
    assert.deepEqual(
      JSON.parse(await read(p, id)).journal,
      JSON.parse(second).journal,
    );
    await p.click('#appNav [data-route-view="journal"]');
    await unlock(p);
  }
  if (lang === 'en') {
    const other = await ctx.newPage();
    await other.goto(base + 'global?lang=en#journal');
    await unlock(other);
    await other.fill('#reflection', 'third');
    await other.click('#saveJournal');
    await wait(other);
    await p.waitForSelector('#journalEditor', { state: 'hidden' });
    assert.equal(await p.textContent(list), '');
    await other.close();
    await p.reload();
    await unlock(p);
    assert.ok((await p.textContent(list)).includes('third'));
  }
  const saved = await read(p, id);
  if (!advanced && lang === 'es') {
    await p.goto(base + 'privacy');
    p.on('dialog', (d) => d.accept());
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      p.click('#localExport'),
    ]);
    const file = readFileSync(await download.path());
    assert.ok(!file.includes('private-synthetic'));
    assert.equal(JSON.parse(file).local[id], saved);
    await p.evaluate((k) => localStorage.removeItem(k), id);
    await p.setInputFiles('#restoreLocal', {
      name: 'synthetic.json',
      mimeType: 'application/json',
      buffer: file,
    });
    await p.waitForFunction(
      () => !document.querySelector('#restoreLocal').value,
    );
    assert.equal(await read(p, id), saved);
    await p.click('#secureBackup summary');
    const separate = 'different synthetic backup secret';
    await p.fill('#backupPass', separate);
    await p.fill('#backupRepeat', separate);
    const [locked] = await Promise.all([
      p.waitForEvent('download'),
      p.click('#protectExport'),
    ]);
    const protectedFile = readFileSync(await locked.path());
    assert.ok(!protectedFile.includes('private-synthetic'));
    assert.ok(!protectedFile.includes(JSON.parse(saved).journal.box));
    await p.evaluate((k) => localStorage.removeItem(k), id);
    await p.fill('#backupPass', separate);
    await p.setInputFiles('#protectFile', {
      name: 'locked.json',
      mimeType: 'application/json',
      buffer: protectedFile,
    });
    await p.click('#protectRestore');
    await p.waitForFunction(
      () => !document.querySelector('#protectRestore').disabled,
    );
    assert.equal(await read(p, id), saved);
    await visit();
    await unlock(p, separate);
    assert.ok(await p.isHidden('#journalEditor'));
    await unlock(p);
    assert.ok((await p.textContent(list)).includes(marker));
  }
  const changed = JSON.parse(saved);
  const s = changed.journal.box;
  changed.journal.box = (s[0] === 'B' ? 'A' : 'B') + s.slice(1);
  await set(p, id, JSON.stringify(changed));
  await p.reload();
  if (advanced) await p.click('nav [data-page="journal"]');
  await unlock(p);
  assert.equal(await p.textContent(list), '');
  assert.equal(await read(p, id), JSON.stringify(changed));
  await set(p, id, saved);
  await p.reload();
  if (advanced) await p.click('nav [data-page="journal"]');
  await unlock(p);
  if (!p.listenerCount('dialog')) p.once('dialog', (d) => d.accept());
  await p.click('#journal-remove');
  await wait(p);
  assert.deepEqual(JSON.parse(await read(p, id)).journal.at(-1), entry);
  if (lang === 'pt') {
    const many = {
      ...sample,
      journal: Array.from({ length: 366 }, () => entry),
    };
    await set(p, id, JSON.stringify(many));
    await p.reload();
    await enable(p);
    await unlock(p);
    assert.equal(await p.locator('#journalEntries .entry').count(), 366);
    await p.fill('#reflection', 'private-synthetic-367');
    await p.click('#saveJournal');
    await wait(p);
    await p.reload();
    await unlock(p);
    assert.equal(await p.locator('#journalEntries .entry').count(), 367);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Offline journal, migration, integrity, privacy and opt-out passed',
    advanced ? 'advanced' : lang,
  );
  await ctx.close();
}
(async () => {
  const { build } = await import('../infra/build.mjs'),
    { preview } = await import('../infra/preview.mjs');
  const site = join(mkdtempSync(join(tmpdir(), 'bl-journal-')), 'public');
  build(site);
  const server = preview(site);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    for (const lang of ['es', 'en', 'pt']) await check(browser, base, lang);
    await check(browser, base, 'es', true);
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
