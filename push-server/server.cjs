'use strict';
const http = require('node:http'),
  crypto = require('node:crypto'),
  { DatabaseSync } = require('node:sqlite'),
  webpush = require('web-push'),
  {
    hash,
    validate,
    due,
    deliveryTTL,
    sql,
    summary,
    record,
    recoveryEndpoint,
    matchesDevice,
    issueKey,
    validCancel,
  } = require('./policy.cjs');
const env = process.env,
  origin = env.APP_ORIGIN || 'https://caye2404.github.io';
if (
  !env.VAPID_PUBLIC_KEY ||
  !env.VAPID_PRIVATE_KEY ||
  !env.VAPID_SUBJECT ||
  !env.PILOT_CODE ||
  env.PILOT_CODE.length < 24 ||
  !env.PUSH_DB
)
  throw Error('Missing private deployment configuration');
webpush.setVapidDetails(
  env.VAPID_SUBJECT,
  env.VAPID_PUBLIC_KEY,
  env.VAPID_PRIVATE_KEY,
);
const db = new DatabaseSync(env.PUSH_DB);
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, data TEXT NOT NULL, expires INTEGER NOT NULL, last_slot TEXT NOT NULL DEFAULT '');",
);
const statements = Object.fromEntries(
  Object.entries(sql).map(([k, q]) => [k, db.prepare(q)]),
);
const del = db.prepare('DELETE FROM subscriptions WHERE id=?'),
  all = db.prepare('SELECT * FROM subscriptions LIMIT 100');
function same(a, b) {
  return (
    typeof a === 'string' &&
    crypto.timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)))
  );
}
const rates = new Map();
function allowed(req) {
  const k =
      (req.url === '/unsubscribe' ? 'delete:' : 'write:') +
      (req.socket.remoteAddress || 'unknown'),
    n = Date.now(),
    v = rates.get(k);
  if (rates.size > 10000) rates.clear();
  if (!v || v.until < n) {
    rates.set(k, { count: 1, until: n + 60000 });
    return true;
  }
  return ++v.count <= 20;
}
async function body(req) {
  let s = '';
  for await (const c of req) {
    s += c;
    if (Buffer.byteLength(s) > 8192) throw Error('large');
  }
  return JSON.parse(s);
}
function reply(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  });
  res.end(JSON.stringify(data));
}
const server = http.createServer(async (req, res) => {
  try {
    if (req.headers.origin !== origin) return reply(res, 403, { ok: false });
    if (req.method === 'OPTIONS') return reply(res, 200, {});
    if (!allowed(req)) return reply(res, 429, { ok: false });
    if (req.url === '/config' && req.method === 'GET')
      return reply(res, 200, { publicKey: env.VAPID_PUBLIC_KEY });
    if (
      req.method === 'POST' &&
      req.headers['content-type']?.split(';')[0].trim() !== 'application/json'
    )
      return reply(res, 415, { ok: false });
    if (req.url === '/subscribe' && req.method === 'POST') {
      const x = await body(req);
      if (!same(x.pilotCode, env.PILOT_CODE))
        return reply(res, 403, { ok: false });
      const v = validate(x);
      if (!v) return reply(res, 400, { ok: false });
      const now = Date.now();
      statements.cleanup.run(now);
      try {
        const raw = Buffer.from(v.subscription.keys.p256dh, 'base64url');
        if (raw[0] !== 4) throw Error();
        crypto.ECDH.convertKey(raw, 'prime256v1');
      } catch {
        return reply(res, 400, { ok: false });
      }
      const endpoint = (v.subscription.endpoint = new URL(
        v.subscription.endpoint,
      ).href);
      const { data, expires } = record(v, now);
      const saved = statements.save.get(
        v.tokenHash,
        endpoint,
        data,
        expires,
        endpoint,
        v.tokenHash,
        100,
        v.tokenHash,
      );
      return saved
        ? reply(res, 200, summary(saved))
        : reply(res, 409, { ok: false });
    }
    if (
      ['/unsubscribe', '/pause', '/resume', '/status', '/cancel-key'].includes(
        req.url,
      ) &&
      req.method === 'POST'
    ) {
      const x = await body(req);
      if (req.url === '/unsubscribe' && x?.cancelKey !== undefined) {
        if (!validCancel(x)) return reply(res, 400, { ok: false });
        return reply(res, 200, {
          ok: true,
          removed: statements.cancel.run(hash(x.cancelKey)).changes === 1,
        });
      }
      if (req.url === '/unsubscribe' && x?.proof !== undefined) {
        const endpoint = recoveryEndpoint(x);
        if (!endpoint) return reply(res, 400, { ok: false });
        const row = statements.device.get(endpoint);
        if (row) {
          if (!matchesDevice(row, x.proof))
            return reply(res, 403, { ok: false });
          if (!statements.revoke.run(row.id, row.data, row.expires).changes)
            return reply(res, 409, { ok: false });
        }
        return reply(res, 200, { ok: true });
      }
      if (typeof x.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(x.token))
        return reply(res, 400, { ok: false });
      const id = hash(x.token);
      if (req.url === '/cancel-key') {
        const cancelKey = issueKey();
        return statements.issue.run(hash(cancelKey), id, Date.now()).changes ===
          1
          ? reply(res, 200, { ok: true, cancelKey })
          : reply(res, 404, { ok: false });
      }
      if (req.url === '/status')
        return reply(res, 200, summary(statements.status.get(id, Date.now())));
      if (req.url !== '/unsubscribe')
        return reply(
          res,
          200,
          summary(
            statements.pause.get(Number(req.url === '/pause'), id, Date.now()),
          ),
        );
      del.run(id);
      return reply(res, 200, { ok: true });
    }
    return reply(res, 404, { ok: false });
  } catch {
    return reply(res, 400, { ok: false });
  }
});
let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const now = new Date();
    statements.cleanup.run(now.getTime());
    for (const row of all.all()) {
      let d;
      try {
        d = JSON.parse(row.data);
        const key = due(now, d, row.last_slot);
        if (!key) continue;
        if (
          !statements.claim.run(
            key,
            row.id,
            row.data,
            row.expires,
            Date.now(),
            key,
          ).changes
        )
          continue;
        const ttl = deliveryTTL(Date.now(), d);
        if (!ttl) continue;
        await webpush.sendNotification(
          d.subscription,
          JSON.stringify({ kind: 'bl-reminder', lang: d.lang }),
          { TTL: ttl, urgency: 'normal', timeout: 5000 },
        );
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410)
          statements.revoke.run(row.id, row.data, row.expires);
      }
    }
  } finally {
    busy = false;
  }
}
module.exports = { server, tick };
if (require.main === module) {
  server.listen(Number(env.PORT || 8080), '127.0.0.1');
  setInterval(() => tick().catch(() => {}), 15000).unref();
}
