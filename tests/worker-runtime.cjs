// Execute the actual Wrangler output on workerd with local D1. All outgoing
// requests terminate in this process. No FCM call or account is required.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { randomBytes, createECDH } = require('node:crypto');
const { Miniflare, Response } = require('miniflare');
const ece = require('http_ece');
const policy = require('../push-server/policy.cjs');
const { resolve } = require('node:path');
const key = () => randomBytes(32).toString('base64url');
const worker = 'https://betofflife-pilot.synthetic.workers.dev';
const pages = 'https://android.betofflife-test.pages.dev';
const endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic';
async function run() {
  const vapid = createECDH('prime256v1'),
    device = createECDH('prime256v1'),
    auth = randomBytes(16);
  const bindings = {
    APP_ORIGIN: pages,
    PUSH_ENABLED: 'true',
    PILOT_CODE: key(),
    RATE_SECRET: key(),
    VAPID_SUBJECT: 'mailto:test@example.org',
    VAPID_PUBLIC_KEY: vapid.generateKeys().toString('base64url'),
    VAPID_PRIVATE_KEY: Buffer.from(
      vapid.getPrivateKey('hex').padStart(64, '0'),
      'hex',
    ).toString('base64url'),
  };
  const subscription = {
    endpoint,
    keys: {
      auth: auth.toString('base64url'),
      p256dh: device.generateKeys().toString('base64url'),
    },
  };
  const notifications = [];
  const mf = new Miniflare({
    host: '127.0.0.1',
    modules: true,
    script: readFileSync(resolve(process.argv[2]), 'utf8'),
    compatibilityDate: '2026-06-01',
    compatibilityFlags: ['nodejs_compat'],
    bindings,
    d1Databases: ['DB'],
    outboundService: async (req) => {
      assert.equal(req.url, endpoint);
      assert.equal(req.method, 'POST');
      assert.equal(req.headers.get('ttl'), '300');
      assert.equal(req.headers.get('content-encoding'), 'aes128gcm');
      assert.ok(req.headers.get('authorization')?.startsWith('vapid t='));
      const body = Buffer.from(await req.arrayBuffer());
      assert.ok(!body.includes('bl-reminder'));
      const plain = ece.decrypt(body, {
        version: 'aes128gcm',
        privateKey: device,
        authSecret: auth,
      });
      notifications.push(JSON.parse(plain.toString()));
      return new Response(null, { status: 201 });
    },
  });
  try {
    const db = await mf.getD1Database('DB');
    const ddl = readFileSync(
      require.resolve('../push-worker/schema.sql'),
      'utf8',
    )
      .replace(/^--.*$/gm, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    await db.batch(ddl.map((s) => db.prepare(s)));
    const check = readFileSync(
      require.resolve('../push-worker/check.sql'),
      'utf8',
    )
      .replace(/^--.*$/gm, '')
      .trim();
    assert.equal((await db.prepare(check).first()).compatible, 1);
    console.log('D1 structure and unique endpoint verified');
    const post = async (path, data) => {
      const response = await mf.dispatchFetch(worker + '/' + path, {
        method: 'POST',
        headers: { origin: pages, 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
      assert.equal(response.status, 200, path);
      return response.json();
    };
    const service = await mf.getWorker();
    for (const lang of ['es', 'en', 'pt']) {
      const token = key(),
        zone = 'America/Argentina/Buenos_Aires',
        time = Date.now();
      const tick = () =>
        service.scheduled({ scheduledTime: time, cron: '* * * * *' });
      const before = notifications.length;
      const result = await post('subscribe', {
        token,
        subscription,
        pilotCode: bindings.PILOT_CODE,
        zone,
        lang,
        times: [policy.slot(new Date(time), zone).time],
        days: 'ongoing',
        ongoing: true,
      });
      assert.equal(result.expires, null);
      assert.equal((await post('pause', { token })).paused, true);
      await tick();
      assert.equal(notifications.length, before);
      assert.equal((await post('resume', { token })).paused, false);
      await tick();
      await tick();
      assert.equal(notifications.length, before + 1);
      assert.deepEqual(notifications.at(-1), { kind: 'bl-reminder', lang });
      await post('unsubscribe', { token });
      assert.equal((await post('status', { token })).active, false);
      await tick();
      assert.equal(notifications.length, before + 1);
      console.log(
        lang,
        'workerd + local D1: pause, cron, decrypted synthetic Web Push, deduplication, cancellation passed',
      );
    }
    assert.equal(
      (await db.prepare('select count(*) as n from subscriptions').first()).n,
      0,
    );
  } finally {
    await mf.dispose();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 130));
  process.exitCode = 1;
});
