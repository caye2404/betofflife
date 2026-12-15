// Local production-shaped package only. No user profile or public requests.
const { chromium } = require('playwright');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const { build } = await import('../infra/build.mjs');
  const { preview } = await import('../infra/preview.mjs');
  const dir = join(mkdtempSync(join(tmpdir(), 'bl-readiness-')), 'web');
  const { files } = build(dir);
  const server = preview(dir);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  server.unref();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const ctx = await chromium.launchPersistentContext('', {
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chromium' }),
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.name));
    page.on('request', (r) => {
      if (!r.url().startsWith(base) || r.method() !== 'GET')
        errors.push('unexpected request');
    });
    await page.goto(base);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    const cdp = await ctx.newCDPSession(page);
    const manifest = await cdp.send('Page.getAppManifest');
    assert.equal(manifest.url, base + 'manifest.webmanifest');
    assert.deepEqual(manifest.errors, []);
    const m = JSON.parse(manifest.data);
    assert.equal(m.display, 'standalone');
    assert.equal(new URL(m.scope, manifest.url).href, base);
    assert.equal(new URL(m.id, manifest.url).href, base);
    const start = new URL(m.start_url, manifest.url);
    assert.equal(start.origin, new URL(base).origin);
    assert.deepEqual(
      (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,
      [],
    );
    console.log('Chromium manifest and installability checks passed');
    const labels = {
      es: 'Quiero empezar',
      en: 'I want to start',
      pt: 'Quero começar',
    };
    const pages = files.filter((n) => n.endsWith('.html') && n !== '404.html');
    const axe = require.resolve('axe-core/axe.min.js');
    let scans = 0;
    for (const lang of Object.keys(labels)) {
      for (const name of pages) {
        if (name === 'advanced.html' && lang !== 'es') continue;
        await page.goto(base + name + '?lang=' + lang);
        assert.equal(
          (await page.getAttribute('html', 'lang')).split('-')[0],
          lang,
          name,
        );
        if (name === 'privacy.html') await page.click('#secureBackup summary');
        // Playwright injects the local audit through the execution context.
        // No script or exception is added to the application CSP.
        await page.evaluate(require('node:fs').readFileSync(axe, 'utf8'));
        const findings = await page.evaluate(async () =>
          (
            await axe.run({
              runOnly: {
                type: 'tag',
                values: [
                  'wcag2a',
                  'wcag2aa',
                  'wcag21a',
                  'wcag21aa',
                  'wcag22aa',
                ],
              },
            })
          ).violations.map((v) => [v.id, v.nodes[0].target]),
        );
        assert.deepEqual(
          findings,
          [],
          lang + ' ' + name + ' ' + JSON.stringify(findings),
        );
        scans++;
      }
    }
    console.log(scans, 'automated accessibility page/language checks passed');
    await ctx.setOffline(true);
    assert.ok((await page.goto(start.href)).ok());
    for (const [lang, label] of Object.entries(labels)) {
      for (const name of ['index', 'welcome']) {
        await page.goto(base + name + '.html?lang=' + lang);
        const link = page.getByRole('link', { name: label, exact: true });
        assert.ok((await link.boundingBox()).height >= 44);
        await link.tap();
        await page.waitForURL(
          (u) => u.pathname === '/care' && u.search === '?lang=' + lang,
        );
        assert.equal(await page.locator('#steps li').count(), 4);
        assert.ok(await page.isVisible('#support'));
      }
    }
    assert.deepEqual(errors, []);
    console.log('Offline start URL and six localized entry taps passed');
  } finally {
    await ctx.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
