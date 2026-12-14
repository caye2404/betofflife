import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const req = new Request('https://example.test/');
test('health uses only read-only SQL', async () => {
  const res = await worker.fetch(req, {
    DB: {
      prepare(sql) {
        assert.equal(sql, 'SELECT 1');
        return { first: async () => ({ 1: 1 }) };
      },
    },
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).database, 'connected');
});
test('missing binding fails closed', async () =>
  assert.equal((await worker.fetch(req, {})).status, 503));
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createECDH, randomBytes } from 'node:crypto';
import { tick } from './worker.mjs';
import policy from '../push-server/policy.cjs';

const key = () => randomBytes(32).toString('base64url');
const origin = 'https://caye2404.github.io';
function setup() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const DB = {
    prepare(query) {
      const s = sql.prepare(query);
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        first: async () => s.get(...args),
        run: async () => ({ meta: s.run(...args) }),
        all: async () => ({ results: s.all(...args) }),
      };
    },
  };
  const vapid = createECDH('prime256v1');
  const env = {
    DB,
    PUSH_ENABLED: 'true',
    PILOT_CODE: key(),
    RATE_SECRET: key(),
    VAPID_PUBLIC_KEY: vapid.generateKeys().toString('base64url'),
    VAPID_PRIVATE_KEY: Buffer.from(
      vapid.getPrivateKey('hex').padStart(64, '0'),
      'hex',
    ).toString('base64url'),
    VAPID_SUBJECT: 'mailto:test@example.org',
  };
  const zone = 'America/Argentina/Buenos_Aires';
  const now = Date.now();
  const data = {
    pilotCode: env.PILOT_CODE,
    token: key(),
    lang: 'pt',
    days: 7,
    zone,
    times: [policy.slot(new Date(now), zone).time],
    subscription: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test',
      keys: {
        auth: randomBytes(16).toString('base64url'),
        p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
      },
    },
  };
  const call = (path, body, source = origin, ip = '192.0.2.1') =>
    worker.fetch(
      new Request('https://example.test/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          origin: source,
          'Content-Type': 'application/json',
          'CF-Connecting-IP': ip,
        },
        body: body && JSON.stringify(body),
      }),
      env,
    );
  const rows = () => sql.prepare('SELECT * FROM subscriptions').all();
  return { data, env, sql, now, rows, call };
}

test('restrict origin, opt-in, body size and pilot code; only public VAPID key leaves config', async () => {
  const { call, env, data, rows } = setup();
  assert.equal(
    (await call('subscribe', data, 'https://example.net')).status,
    403,
  );
  assert.deepEqual(await (await call('config')).json(), {
    publicKey: env.VAPID_PUBLIC_KEY,
  });
  for (const [patch, status] of [
    [{ pilotCode: key() }, 403],
    [{ extra: 'x'.repeat(8192) }, 400],
    [{ zone: 'bad' }, 400],
    [
      {
        subscription: {
          ...data.subscription,
          keys: { ...data.subscription.keys, p256dh: 'a'.repeat(87) },
        },
      },
      400,
    ],
  ]) {
    assert.equal(
      (await call('subscribe', { ...data, ...patch })).status,
      status,
    );
  }
  env.PUSH_ENABLED = 'false';
  assert.equal((await call('subscribe', data)).status, 503);
  assert.equal(rows().length, 0);
});

test('token ownership, minimal storage, renewal and idempotent deletion even while paused', async () => {
  const { call, env, data, rows, now } = setup();
  for (const lang of ['es', 'en', 'pt']) {
    const result = await call('subscribe', { ...data, lang, story: 'private' });
    assert.equal(result.status, 200);
    assert.ok((await result.json()).expires >= now + 7 * 86400000);
    assert.equal(rows().length, 1);
    assert.equal(JSON.parse(rows()[0].data).lang, lang);
    for (const secret of [data.token, data.pilotCode, 'private'])
      assert.ok(!JSON.stringify(rows()).includes(secret));
  }
  assert.equal(
    (await call('subscribe', { ...data, token: key() })).status,
    409,
  );
  await call('unsubscribe', { token: key() });
  assert.equal(rows().length, 1);
  env.PUSH_ENABLED = 'false';
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await call('unsubscribe', { token: data.token })).status,
      200,
    );
  assert.equal(rows().length, 0);
});

test('persistent rate limit separates deletion and never stores raw IP', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { call, data, sql } = setup();
  await call('subscribe', data);
  for (let i = 1; i < 10; i++) {
    assert.equal((await call('subscribe', data)).status, 200);
  }
  assert.equal((await call('subscribe', data)).status, 429);
  assert.ok(
    !JSON.stringify(sql.prepare('SELECT * FROM push_limits').all()).includes(
      '192.0.2.1',
    ),
  );
  assert.equal((await call('unsubscribe', data)).status, 200);
});

test('pilot capacity still allows updates', async () => {
  const { call, data } = setup();
  for (let i = 0; i < 16; i++) {
    const res = await call(
      'subscribe',
      {
        ...data,
        token: i ? key() : data.token,
        subscription: {
          ...data.subscription,
          endpoint: data.subscription.endpoint + (i || ''),
        },
      },
      origin,
      '192.0.2.' + (i + 1),
    );
    assert.equal(res.status, i === 15 ? 409 : 200);
  }
  assert.equal((await call('subscribe', data)).status, 200);
});

test('sign and encrypt once for concurrent ticks and preserve slot across edits', async () => {
  const { call, data, env, now, rows } = setup();
  await call('subscribe', data);
  let sent = 0;
  const send = async (url, payload) => {
    assert.equal(url, data.subscription.endpoint);
    assert.equal(payload.redirect, 'manual');
    assert.match(payload.headers.authorization, /^vapid t=/);
    assert.equal(payload.headers['content-encoding'], 'aes128gcm');
    assert.ok(!Buffer.from(payload.body).includes('bl-reminder'));
    sent++;
    return new Response(null, { status: 201 });
  };
  await tick(env, now - 60000, send);
  assert.equal(sent, 0);
  await Promise.all([tick(env, now, send), tick(env, now, send)]);
  await call('subscribe', data);
  await tick(env, now, send);
  assert.equal(sent, 1);
  assert.equal(rows().length, 1);
});

test('expiry cleanup while paused and removal on provider revocation', async () => {
  const { call, data, env, now, rows, sql } = setup();
  for (const status of [404, 410]) {
    await call('subscribe', data);
    await tick(env, now, async () => new Response(null, { status }));
    assert.equal(rows().length, 0);
  }
  await call('subscribe', data);
  sql.exec(
    'UPDATE subscriptions SET expires=0; UPDATE push_limits SET until_ms=0',
  );
  env.PUSH_ENABLED = 'false';
  await worker.scheduled({ scheduledTime: now }, env);
  assert.equal(rows().length, 0);
  assert.equal(sql.prepare('SELECT count(*) n FROM push_limits').get().n, 0);
});
