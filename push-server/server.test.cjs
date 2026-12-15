const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, createECDH } = require('node:crypto');
const push = require('web-push');
const { slot, hash } = require('./policy.cjs');

test('Node loopback supports the same lifecycle without sending network pushes', async (t) => {
  const key = () => randomBytes(32).toString('base64url');
  const vapid = push.generateVAPIDKeys();
  const origin = 'https://example.org';
  Object.assign(process.env, {
    APP_ORIGIN: origin,
    PUSH_DB: ':memory:',
    PILOT_CODE: key(),
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
    VAPID_SUBJECT: 'mailto:test@example.org',
  });
  const sent = t.mock.method(push, 'sendNotification', async () => ({
    statusCode: 201,
  }));
  const { server, tick } = require('./server.cjs');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const id = { token: key() };
  async function call(path, body = id) {
    const res = await fetch(
      'http://127.0.0.1:' + server.address().port + '/' + path,
      {
        method: 'POST',
        headers: { origin, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    assert.equal(res.status, 200);
    return res.json();
  }
  const now = Date.now();
  t.mock.timers.enable({ apis: ['Date'], now });
  const data = {
    ...id,
    pilotCode: process.env.PILOT_CODE,
    zone: 'UTC',
    lang: 'en',
    times: [slot(new Date(now), 'UTC').time],
    days: 'ongoing',
    ongoing: true,
    subscription: {
      endpoint: 'https://web.push.apple.com/test',
      keys: {
        p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
        auth: randomBytes(16).toString('base64url'),
      },
    },
  };
  assert.equal((await call('subscribe', data)).expires, null);
  assert.equal((await call('pause')).paused, true);
  await tick();
  assert.equal(sent.mock.callCount(), 0);
  assert.equal((await call('status', { token: key() })).active, false);
  assert.equal((await call('resume')).paused, false);
  await tick();
  assert.equal(sent.mock.callCount(), 1);
  assert.ok(
    (await call('subscribe', { ...data, days: 30, ongoing: false })).expires >
      now,
  );
  const { endpoint, keys } = data.subscription;
  const proof = hash(
    JSON.stringify(['betofflife-revoke-v1', endpoint, keys.p256dh, keys.auth]),
  );
  await call('unsubscribe', { endpoint, proof });
  assert.equal((await call('status')).active, false);
  await call('subscribe', data);
  const { cancelKey } = await call('cancel-key');
  assert.equal((await call('unsubscribe', { cancelKey })).removed, true);
  await call('subscribe', data);
  await call('unsubscribe');
  assert.equal((await call('status')).active, false);
});
