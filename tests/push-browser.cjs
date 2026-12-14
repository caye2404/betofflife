// No live push service. Chromium runs the real page against the Worker with
// in-memory SQLite. Only browser permission, subscription and transport are simulated.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createECDH, randomBytes } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '..');
const app = 'https://app.test',
  api = 'https://pilot.test';
const key = () => randomBytes(32).toString('base64url');
const publicKey = () =>
  createECDH('prime256v1').generateKeys().toString('base64url');
async function check(browser, worker, lang) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(path.join(root, 'push-worker/schema.sql'), 'utf8'));
  const env = {
    APP_ORIGIN: app,
    PUSH_ENABLED: 'true',
    PILOT_CODE: key(),
    RATE_SECRET: key(),
    VAPID_PUBLIC_KEY: publicKey(),
    VAPID_PRIVATE_KEY: key(),
    VAPID_SUBJECT: 'mailto:test@example.org',
    DB: {
      prepare(query) {
        const s = db.prepare(query);
        let args = [];
        return {
          bind(...params) {
            args = params;
            return this;
          },
          first: () => s.get(...args),
          run: () => ({ meta: s.run(...args) }),
        };
      },
    },
  };
  const page = await browser.newPage({
    viewport: { width: 320, height: 720 },
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let offline = false;
  await page.route('**/*', async (route) => {
    const r = route.request(),
      url = new URL(r.url());
    if (url.origin === api) {
      if (offline) return route.abort();
      const res = await worker.fetch(
        new Request(url, {
          method: r.method(),
          headers: r.headers(),
          body: r.postData(),
        }),
        env,
      );
      return route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: await res.text(),
      });
    }
    if (url.origin !== app) return route.abort();
    if (url.pathname === '/push-config.js')
      return route.fulfill({
        contentType: 'application/javascript',
        body: 'window.BETOFFLIFE_PUSH_URL="' + api + '";',
      });
    const file = path.basename(url.pathname);
    if (!/^[\w.-]+\.(js|html|css|png|webmanifest)$/.test(file))
      return route.abort();
    return route.fulfill({ path: path.join(root, file) });
  });
  await page.addInitScript(
    (sub) => {
      window.prompts = 0;
      Notification.requestPermission = async () => {
        window.prompts++;
        return 'granted';
      };
      const subscription = { toJSON: () => sub, unsubscribe: async () => true };
      Object.defineProperty(navigator, 'serviceWorker', {
        value: {
          register: async () => ({}),
          ready: Promise.resolve({
            pushManager: { getSubscription: async () => subscription },
          }),
        },
      });
    },
    {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test',
      keys: {
        p256dh: publicKey(),
        auth: randomBytes(16).toString('base64url'),
      },
    },
  );
  await page.goto(app + '/reminders.html?lang=' + lang);
  await page.evaluate(() =>
    localStorage.setItem('betofflife-journey-v1', 'preserve'),
  );
  await page.selectOption('#pushDays', 'ongoing');
  assert.equal(await page.inputValue('#duration'), '30');
  await page.fill('#pushCode', env.PILOT_CODE);
  await page.click('#pushOn');
  assert.equal(await page.evaluate(() => window.prompts), 0);
  await page.check('#ongoingConsent');
  await page.check('#quiet');
  await page.click('#pushOn');
  await page.waitForSelector('#pushPause:enabled');
  assert.equal(
    db.prepare('SELECT expires FROM subscriptions').get().expires,
    -1,
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await page.click('#pushPause');
  await page.waitForSelector('#pushResume:enabled');
  await page.reload();
  await page.waitForSelector('#pushResume:enabled');
  assert.equal(await page.isChecked('#ongoingConsent'), false);
  assert.equal(await page.isChecked('#quiet'), true);
  await page.click('#pushResume');
  await page.waitForSelector('#pushPause:enabled');
  offline = true;
  await page.click('#pushOff');
  await page.waitForSelector('#pushOff:enabled');
  assert.ok(
    await page.evaluate(() => localStorage.getItem('betofflife-push-token-v1')),
  );
  offline = false;
  await page.click('#pushOff');
  await page.waitForSelector('#pushOff', { state: 'hidden' });
  assert.equal(db.prepare('SELECT count(*) n FROM subscriptions').get().n, 0);
  assert.equal(
    await page.evaluate(() => localStorage.getItem('betofflife-journey-v1')),
    'preserve',
  );
  assert.deepEqual(errors, []);
  await page.close();
  db.close();
  console.log(
    lang,
    'consent, layout, pause, reload, resume, offline retry, deletion and progress passed',
  );
}
(async () => {
  const { default: worker } = await import('../push-worker/worker.mjs');
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const lang of ['es', 'en', 'pt']) await check(browser, worker, lang);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
