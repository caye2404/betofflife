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
const origin = 'https://phone.example.test';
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
    APP_ORIGIN: origin,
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

test('single phone by default, including paused and ongoing subscriptions', async () => {
  const { call, data, env, rows } = setup();
  Object.assign(data, { days: 'ongoing', ongoing: true });
  const token = data.token;
  const second = {
    ...data,
    token: key(),
    subscription: {
      ...data.subscription,
      endpoint: data.subscription.endpoint + '2',
    },
  };
  assert.equal((await call('subscribe', data)).status, 200);
  assert.equal((await call('pause', { token })).status, 200);
  assert.equal((await call('subscribe', second)).status, 409);
  assert.equal((await call('subscribe', data)).status, 200);
  assert.equal(rows().length, 1);
  assert.equal((await call('resume', { token })).status, 200);
  for (const value of ['0', '2.0', '16', ' ', 'many']) {
    env.PILOT_DEVICE_LIMIT = value;
    assert.equal((await call('config')).status, 503);
  }
  assert.equal((await call('unsubscribe', { token })).status, 200);
  assert.equal(rows().length, 0);
  env.PILOT_DEVICE_LIMIT = '1';
  assert.equal((await call('subscribe', second)).status, 200);
});
test('pilot capacity still allows updates', async () => {
  const { call, data, env } = setup();
  env.PILOT_DEVICE_LIMIT = '15';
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

test('ongoing requires explicit consent, survives 120 days, and respects owner pause across edits', async (t) => {
  const { env, call, data, now, rows } = setup();
  t.mock.timers.enable({ apis: ['Date'], now });
  const plan = { ...data, days: 'ongoing' };
  for (const patch of [
    {},
    { ongoing: false },
    { ongoing: 'true' },
    { ongoing: true, days: 30 },
    { ongoing: true, days: null },
  ]) {
    assert.equal((await call('subscribe', { ...plan, ...patch })).status, 400);
  }
  assert.equal(rows().length, 0);
  plan.ongoing = true;
  const id = { token: data.token };
  assert.equal((await (await call('subscribe', plan)).json()).expires, null);
  assert.equal(
    (await (await call('pause', { token: key() })).json()).active,
    false,
  );
  const status = await (await call('status', id)).json();
  assert.equal(status.paused, false);
  for (const field of [
    'token',
    'pilotCode',
    'subscription',
    'endpoint',
    'keys',
  ])
    assert.ok(!(field in status));
  env.PUSH_ENABLED = 'false';
  assert.equal((await (await call('pause', id)).json()).paused, true);
  assert.equal((await call('resume', id)).status, 503);
  env.PUSH_ENABLED = 'true';
  assert.equal(
    (await (await call('subscribe', { ...plan, lang: 'en' })).json()).paused,
    true,
  );
  t.mock.timers.tick(120 * 86400000);
  let sent = 0;
  const send = async () => {
    sent++;
    return new Response(null, { status: 201 });
  };
  await tick(env, Date.now(), send);
  assert.equal(sent, 0);
  assert.equal(rows().length, 1);
  assert.equal((await (await call('resume', id)).json()).paused, false);
  await tick(env, Date.now(), send);
  assert.equal(sent, 1);
  await call('unsubscribe', id);
  assert.equal(rows().length, 0);
});

test('finite and legacy plans never extend on pause or resume', async (t) => {
  const { env, call, data, now, rows, sql } = setup();
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const days of [7, 30, 90]) {
    const start = Date.now(),
      id = { token: data.token };
    const response = await (await call('subscribe', { ...data, days })).json();
    assert.equal(response.expires, start + days * 86400000);
    sql.exec(
      "UPDATE subscriptions SET data=json_remove(data,'$.days','$.quiet','$.paused')",
    );
    await call('pause', id);
    t.mock.timers.tick(86400000);
    assert.equal(
      (await (await call('resume', id)).json()).expires,
      response.expires,
    );
    await call('pause', id);
    t.mock.timers.tick((days - 1) * 86400000);
    assert.equal((await (await call('resume', id)).json()).active, false);
    await tick(env, Date.now(), () => assert.fail());
    assert.equal(rows().length, 0);
  }
});

test('quiet hours use local wall time and allow the end minute', async () => {
  const { data, call } = setup();
  const plan = {
    ...data,
    zone: 'UTC',
    times: ['22:00', '01:00', '07:00'],
    quiet: ['22:00', '07:00'],
  };
  for (const quiet of [
    ['04:00', '04:00'],
    ['24:00', '12:00'],
    ['21:30', '08:00'],
    ['xx'],
    {},
  ]) {
    assert.equal((await call('subscribe', { ...plan, quiet })).status, 400);
  }
  assert.equal((await call('subscribe', plan)).status, 200);
  for (const hour of ['22', '01', '07'])
    assert.equal(
      !!policy.due(new Date('2026-01-01T' + hour + ':00Z'), plan, ''),
      hour === '07',
    );
  plan.quiet = ['06:00', '09:00'];
  assert.equal(policy.due(new Date('2026-01-01T07:00Z'), plan, ''), null);
});

test('pause invalidates already read snapshots and stale claims', async () => {
  const { data, call, rows, sql } = setup();
  await call('subscribe', data);
  const row = rows()[0];
  await call('pause', { token: data.token });
  assert.equal(
    sql
      .prepare(policy.sql.claim)
      .run('slot', row.id, row.data, row.expires, Date.now(), 'slot').changes,
    0,
  );
});

test('device proof can only revoke the exact subscription, including while paused', async () => {
  const { env, call, data, rows } = setup();
  const { endpoint, keys } = data.subscription;
  const proof = policy.hash(
    JSON.stringify(['betofflife-revoke-v1', endpoint, keys.p256dh, keys.auth]),
  );
  const body = { endpoint, proof };
  await call('subscribe', { ...data, days: 'ongoing', ongoing: true });
  await call('pause', { token: data.token });
  for (const path of ['status', 'pause', 'resume'])
    assert.equal((await call(path, body)).status, 400);
  env.PUSH_ENABLED = 'false';
  assert.equal(
    (await call('unsubscribe', { endpoint, proof: '0'.repeat(64) })).status,
    403,
  );
  assert.equal(
    (await call('unsubscribe', { ...body, token: data.token })).status,
    400,
  );
  assert.equal(
    (await call('unsubscribe', { ...body, endpoint: 'https://example.org/' }))
      .status,
    400,
  );
  assert.equal(rows().length, 1);
  for (let i = 0; i < 2; i++)
    assert.deepEqual(await (await call('unsubscribe', body)).json(), {
      ok: true,
    });
  assert.equal(rows().length, 0);
  env.PUSH_ENABLED = 'true';
  await call('subscribe', {
    ...data,
    subscription: {
      endpoint,
      keys: { ...keys, auth: randomBytes(16).toString('base64url') },
    },
  });
  assert.equal((await call('unsubscribe', body)).status, 403);
  assert.equal(rows().length, 1);
});

test('offline cancellation key only removes one plan and can rotate while paused', async () => {
  const { env, call, data, rows } = setup();
  env.PILOT_DEVICE_LIMIT = '2';
  const id = { token: data.token };
  await call('subscribe', { ...data, days: 'ongoing', ongoing: true });
  const other = {
    ...data,
    token: key(),
    subscription: {
      ...data.subscription,
      endpoint: data.subscription.endpoint + '2',
    },
  };
  await call('subscribe', other);
  const first = await (await call('cancel-key', id)).json();
  assert.equal((await call('cancel-key', { token: key() })).status, 404);
  await call('pause', id);
  const { cancelKey } = await (await call('cancel-key', id)).json();
  assert.match(cancelKey, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(rows()).includes(cancelKey));
  assert.ok(
    !JSON.stringify(await (await call('status', id)).json()).includes(
      'cancelHash',
    ),
  );
  for (const action of ['pause', 'resume', 'status', 'cancel-key'])
    assert.equal((await call(action, { cancelKey })).status, 400);
  await call('subscribe', {
    ...data,
    days: 'ongoing',
    ongoing: true,
    times: ['12:00'],
  });
  env.PUSH_ENABLED = 'false';
  const revoke = async (body) =>
    (await (await call('unsubscribe', body)).json()).removed;
  assert.equal(await revoke({ cancelKey: first.cancelKey }), false);
  assert.equal(await revoke({ cancelKey }), true);
  assert.equal(await revoke({ cancelKey }), false);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].endpoint, other.subscription.endpoint);
});

test('nearby alerts are rejected before persistence, including across midnight', async () => {
  const { call, data, rows } = setup();
  for (const times of [
    ['08:00', '08:14'],
    ['23:55', '00:03'],
  ]) {
    assert.equal((await call('subscribe', { ...data, times })).status, 400);
  }
  assert.equal(rows().length, 0);
  assert.equal(
    (await call('subscribe', { ...data, times: ['23:55', '00:10'] })).status,
    200,
  );
});

test('quiet hours shorten provider retries, including DST and a late tick', async (t) => {
  const at = Date.parse('2026-01-01T21:59:30Z');
  t.mock.timers.enable({ apis: ['Date'], now: at });
  const { call, data, env } = setup();
  const plan = {
    ...data,
    times: ['21:59'],
    zone: 'UTC',
    quiet: ['22:00', '07:00'],
  };
  assert.equal((await call('subscribe', plan)).status, 200);
  let sends = 0;
  await tick(env, at, async (url, payload) => {
    assert.equal(Number(payload.headers.ttl), 25);
    sends++;
    return new Response(null, { status: 201 });
  });
  assert.equal(sends, 1);
  assert.equal(policy.deliveryTTL(at + 26000, plan), 0);
  assert.equal(policy.deliveryTTL(at + 30000, plan), 0);
  assert.equal(policy.deliveryTTL(Date.parse('2026-01-02T07:00Z'), plan), 300);
  assert.equal(
    policy.deliveryTTL(Date.parse('2026-03-08T06:59:30Z'), {
      zone: 'America/New_York',
      quiet: ['02:30', '04:00'],
    }),
    25,
  );
});

import { generatePilotKeys, saveNewKeys } from './pilot-keys.mjs';
test('private pilot requires an exact dedicated origin and matching VAPID keys', async () => {
  const { env, call, data, rows, now } = setup();
  const credentials = generatePilotKeys();
  Object.assign(env, credentials);
  data.pilotCode = credentials.PILOT_CODE;
  assert.notEqual(credentials.PILOT_CODE, credentials.RATE_SECRET);
  assert.throws(() =>
    saveNewKeys(new URL('../pilot.json', import.meta.url).pathname),
  );
  assert.equal((await call('subscribe', data)).status, 200);
  for (const source of [
    undefined,
    'http://phone.example.test',
    'https://caye2404.github.io',
    'https://example.test/app/',
    'https://example.test/',
  ]) {
    env.APP_ORIGIN = source;
    const response = await worker.fetch(req, env);
    assert.equal((await response.json()).notifications, 'pending');
    await tick(env, now, () => assert.fail());
  }
  env.APP_ORIGIN = origin;
  env.VAPID_PRIVATE_KEY = generatePilotKeys().VAPID_PRIVATE_KEY;
  assert.equal((await call('config')).status, 503);
  assert.equal((await call('subscribe', data)).status, 503);
  await tick(env, now, () => assert.fail());
  assert.equal((await call('pause', { token: data.token })).status, 200);
  assert.equal((await call('unsubscribe', { token: data.token })).status, 200);
  assert.equal(rows().length, 0);
});

test('read-only D1 preflight distinguishes missing and compatible schemas without inspecting rows', () => {
  const db = new DatabaseSync(':memory:');
  const check = readFileSync(new URL('./check.sql', import.meta.url), 'utf8');
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  assert.equal(db.prepare(check).get().compatible, 0);
  db.exec(schema);
  db.exec(schema);
  db.exec('PRAGMA query_only = ON');
  assert.equal(db.prepare(check).get().compatible, 1);
  db.close();
});

test('preflight refuses unrelated structures, changed columns and misleading indexes', () => {
  const check = readFileSync(new URL('./check.sql', import.meta.url), 'utf8');
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  for (const mutation of [
    'CREATE TABLE unrelated(id INT)',
    'ALTER TABLE subscriptions ADD COLUMN foreign_value TEXT',
    'CREATE TRIGGER unexpected AFTER INSERT ON subscriptions BEGIN SELECT 1; END',
    'DROP INDEX push_limits_expiry; CREATE INDEX push_limits_expiry ON push_limits(attempts)',
  ]) {
    const db = new DatabaseSync(':memory:');
    db.exec(schema + mutation);
    db.exec('PRAGMA query_only = ON');
    assert.equal(db.prepare(check).get().compatible, 0);
    db.close();
  }
});

import {
  mkdtempSync,
  chmodSync,
  statSync,
  unlinkSync,
  rmdirSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test(
  'pilot key export requires private custody and never overwrites a prior file',
  { skip: process.platform === 'win32' },
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'bl-key-check-'));
    const path = join(dir, 'fixture.json');
    try {
      chmodSync(dir, 0o755);
      assert.throws(() => saveNewKeys(path));
      assert.ok(!existsSync(path));
      chmodSync(dir, 0o700);
      saveNewKeys(path);
      assert.equal(statSync(path).mode & 0o777, 0o600);
      const original = readFileSync(path);
      assert.throws(() => saveNewKeys(path));
      assert.ok(original.equals(readFileSync(path)));
    } finally {
      if (existsSync(path)) unlinkSync(path);
      rmdirSync(dir);
    }
  },
);
