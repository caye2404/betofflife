import { timingSafeEqual, createHmac, createECDH } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import policy from '../push-server/policy.cjs';

const { hash, validate, endpointOK, due, record, summary, sql } = policy;
const originDefault = 'https://caye2404.github.io';
const cap = 15; // Allow a claim, a push and a possible removal per device on Free.

// Do not enable registration or delivery on a shared Pages origin.
// An existing subscription can still be paused or revoked when disabled.
function validPilot(env) {
  try {
    const u = new URL(env.APP_ORIGIN);
    if (
      u.protocol !== 'https:' ||
      u.origin !== env.APP_ORIGIN ||
      /(^|\.)(github\.io|invalid)\.?$/i.test(u.hostname) ||
      !/^[A-Za-z0-9_-]{43}$/.test(env.VAPID_PRIVATE_KEY) ||
      !/^[A-Za-z0-9_-]{87}$/.test(env.VAPID_PUBLIC_KEY) ||
      !/^(?:[1-9]|1[0-5])$/.test(env.PILOT_DEVICE_LIMIT ?? '1') ||
      env.PILOT_CODE === env.RATE_SECRET
    )
      return false;
    const key = createECDH('prime256v1');
    key.setPrivateKey(Buffer.from(env.VAPID_PRIVATE_KEY, 'base64url'));
    return key.getPublicKey().toString('base64url') === env.VAPID_PUBLIC_KEY;
  } catch {
    return false;
  }
}

function ready(env) {
  return (
    env.RATE_SECRET?.length >= 32 &&
    env.PUSH_ENABLED === 'true' &&
    env.PILOT_CODE?.length >= 24 &&
    env.VAPID_PRIVATE_KEY?.length === 43 &&
    env.VAPID_PUBLIC_KEY?.length === 87 &&
    /^(mailto:|https:\/\/)\S+$/.test(env.VAPID_SUBJECT) &&
    validPilot(env)
  );
}

async function allowed(request, env, path) {
  const minute = Math.floor(Date.now() / 60000);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const bucket = createHmac('sha256', env.RATE_SECRET)
    .update([minute, path, ip].join('|'))
    .digest('hex');
  const row = await env.DB.prepare(
    `
    INSERT INTO push_limits VALUES (?, ?, 1)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<10
    RETURNING attempts`,
  )
    .bind(bucket, (minute + 1) * 60000)
    .first();
  return !!row;
}

async function readBody(req) {
  let size = 0;
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of req.body) {
    size += chunk.byteLength;
    if (size > 8192) throw Error();
    text += decoder.decode(chunk, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

async function register(env, x, reply) {
  if (
    typeof x?.pilotCode !== 'string' ||
    !timingSafeEqual(
      Buffer.from(hash(x.pilotCode)),
      Buffer.from(hash(env.PILOT_CODE)),
    )
  ) {
    return reply(403);
  }
  const v = validate(x);
  if (!v) return reply(400);
  const { subscription, tokenHash } = v;
  try {
    await crypto.subtle.importKey(
      'raw',
      Buffer.from(subscription.keys.p256dh, 'base64url'),
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      [],
    );
    subscription.endpoint = new URL(subscription.endpoint).href;
  } catch {
    return reply(400);
  }

  const now = Date.now();
  await env.DB.prepare(sql.cleanup).bind(now).run();
  const { data, expires } = record(v, now);
  const saved = await env.DB.prepare(sql.save)
    .bind(
      tokenHash,
      subscription.endpoint,
      data,
      expires,
      subscription.endpoint,
      tokenHash,
      // Atomic admission in sql.save. Never drop an existing device on change.
      Number(env.PILOT_DEVICE_LIMIT ?? '1'),
      tokenHash,
    )
    .first();
  return saved ? reply(200, summary(saved)) : reply(409);
}

async function handle(req, env) {
  const path = new URL(req.url).pathname;
  const origin = env.APP_ORIGIN || originDefault;
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  const reply = (status, body = { ok: false }) =>
    Response.json(body, { status, headers });
  try {
    if (req.method === 'GET' && path === '/') {
      await env.DB.prepare('SELECT 1').first();
      return reply(200, {
        service: 'BetOffLife',
        status: 'online',
        database: 'connected',
        notifications: ready(env) ? 'configured' : 'pending',
      });
    }
    if (
      ![
        '/config',
        '/subscribe',
        '/unsubscribe',
        '/pause',
        '/resume',
        '/status',
        '/cancel-key',
      ].includes(path)
    )
      return reply(404);
    if (req.headers.get('Origin') !== origin) return reply(403);
    Object.assign(headers, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    if (req.method === 'OPTIONS')
      return new Response(null, { status: 204, headers });
    if (
      !['/pause', '/status', '/unsubscribe', '/cancel-key'].includes(path) &&
      !ready(env)
    )
      return reply(503);
    if (path === '/config')
      return req.method === 'GET'
        ? reply(200, { publicKey: env.VAPID_PUBLIC_KEY })
        : reply(405);
    if (req.method !== 'POST') return reply(405);
    if (
      req.headers.get('Content-Type')?.split(';')[0].trim() !==
      'application/json'
    )
      return reply(415);
    if (!(await allowed(req, env, path))) return reply(429);
    let x;
    try {
      x = await readBody(req);
    } catch {
      return reply(400);
    }
    if (path === '/subscribe') return await register(env, x, reply);
    if (path === '/unsubscribe' && x?.cancelKey !== undefined) {
      if (!policy.validCancel(x)) return reply(400);
      const result = await env.DB.prepare(sql.cancel)
        .bind(hash(x.cancelKey))
        .run();
      return reply(200, { ok: true, removed: result.meta.changes === 1 });
    }
    if (path === '/unsubscribe' && x?.proof !== undefined) {
      const endpoint = policy.recoveryEndpoint(x);
      if (!endpoint) return reply(400);
      const row = await env.DB.prepare(sql.device).bind(endpoint).first();
      if (row) {
        if (!policy.matchesDevice(row, x.proof)) return reply(403);
        const deleted = await env.DB.prepare(sql.revoke)
          .bind(row.id, row.data, row.expires)
          .run();
        if (!deleted.meta.changes) return reply(409);
      }
      return reply(200, { ok: true });
    }
    if (typeof x?.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(x.token))
      return reply(400);
    const id = hash(x.token);
    if (path === '/cancel-key') {
      const cancelKey = policy.issueKey();
      const result = await env.DB.prepare(sql.issue)
        .bind(hash(cancelKey), id, Date.now())
        .run();
      return result.meta.changes === 1
        ? reply(200, { ok: true, cancelKey })
        : reply(404);
    }
    if (path === '/status')
      return reply(
        200,
        summary(await env.DB.prepare(sql.status).bind(id, Date.now()).first()),
      );
    if (path === '/pause' || path === '/resume') {
      const row = await env.DB.prepare(sql.pause)
        .bind(Number(path === '/pause'), id, Date.now())
        .first();
      return reply(200, summary(row));
    }
    await env.DB.prepare('DELETE FROM subscriptions WHERE id=?')
      .bind(hash(x.token))
      .run();
    return reply(200, { ok: true });
  } catch {
    return path === '/'
      ? reply(503, {
          service: 'BetOffLife',
          status: 'error',
          database: 'disconnected',
        })
      : reply(503);
  }
}

async function deliver(env, row, time, send) {
  const d = JSON.parse(row.data);
  const { subscription, lang } = d;
  const slot = due(new Date(time), d, row.last_slot);
  if (!slot || !endpointOK(subscription.endpoint)) return;
  const payload = await buildPushPayload(
    {
      data: { kind: 'bl-reminder', lang },
      options: { ttl: 300, urgency: 'normal' },
    },
    subscription,
    {
      subject: env.VAPID_SUBJECT,
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
    },
  );
  const claim = await env.DB.prepare(sql.claim)
    .bind(slot, row.id, row.data, row.expires, Date.now(), slot)
    .run();
  if (!claim.meta.changes) return;
  const ttl = policy.deliveryTTL(Date.now(), d);
  if (!ttl) return;
  payload.headers.ttl = String(ttl);
  const res = await send(subscription.endpoint, {
    ...payload,
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  });
  await res.body?.cancel();
  if ([404, 410].includes(res.status)) {
    await env.DB.prepare(sql.revoke).bind(row.id, row.data, row.expires).run();
  } else if (!res.ok) throw Error();
}

export async function tick(env, time, send = fetch) {
  const now = Date.now();
  await env.DB.prepare(sql.cleanup).bind(now).run();
  await env.DB.prepare('DELETE FROM push_limits WHERE until_ms<=?')
    .bind(now)
    .run();
  if (!ready(env) || now - time >= 60000) return;
  const { results } = await env.DB.prepare(
    'SELECT * FROM subscriptions LIMIT ?',
  )
    .bind(cap)
    .all();
  const outcomes = await Promise.allSettled(
    results.map((row) => deliver(env, row, time, send)),
  );
  if (outcomes.some((r) => r.status === 'rejected'))
    throw Error('Push delivery failed');
}

export default {
  fetch: handle,
  async scheduled(event, env) {
    await tick(env, event.scheduledTime);
  },
};
