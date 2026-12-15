import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
const opaque = () => randomBytes(32).toString('base64url');
const minute = 60000;
const sessionName = '__Host-bl-session',
  flowName = '__Host-bl-flow';
const cookie = (name, value, seconds) =>
  name +
  '=' +
  value +
  '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' +
  seconds;
function getCookie(req, name) {
  return req.headers.cookie
    ?.split(/; */)
    .find((v) => v.startsWith(name + '='))
    ?.slice(name.length + 1);
}
function checked(result) {
  if (result.error) throw Error();
  return result.data;
}
function identity(result) {
  const user = checked(result).user;
  if (
    !user?.email_confirmed_at ||
    !user.id ||
    !user.email ||
    user.is_anonymous ||
    !/^[^@\s,<>;]+@[^@\s,<>;]+$/.test(user.email)
  )
    throw Error();
  return user;
}
async function body(req) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 4096) throw Error();
    chunks.push(chunk);
  }
  const x = JSON.parse(Buffer.concat(chunks).toString());
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error();
  return x;
}
export function gateway(origin, provider, sendDeletion) {
  if (
    new URL(origin).origin !== origin ||
    !origin.startsWith('https://') ||
    /(^|\.)github\.io\.?$/.test(new URL(origin).hostname)
  )
    throw Error('Dedicated HTTPS origin required');
  // Ephemeral counter keys. Do not store email addresses in the limiter.
  const key = randomBytes(32);
  const proofDigest = (binding, code) =>
    createHmac('sha256', key)
      .update('delete:' + binding + ':' + code)
      .digest();
  const bucketId = (value) =>
    createHmac('sha256', key).update(value).digest('hex');
  const sessions = new Map(),
    flows = new Map(),
    limits = new Map();
  function reap() {
    for (const map of [sessions, flows, limits])
      for (const [key, item] of map)
        if (item.until <= Date.now()) map.delete(key);
  }
  const timer = setInterval(reap, minute);
  timer.unref();
  function limit(key, n) {
    let bucket = limits.get(key);
    if (!bucket || bucket.until <= Date.now()) {
      if (limits.size >= 5000) return false;
      bucket = { until: Date.now() + minute, count: 0 };
      limits.set(key, bucket);
    }
    return ++bucket.count <= n;
  }
  function invalidate(uid, keep) {
    for (const [id, s] of sessions)
      if (s.uid === uid && id !== keep) sessions.delete(id);
  }
  const server = createServer(async (req, res) => {
    const sid = getCookie(req, sessionName);
    const send = (status, data = { ok: false }) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    const ok = (data = {}) => send(200, { ok: true, ...data });
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'none'",
    );
    const callback = '/api/account/callback';
    const back = () => {
      res.writeHead(303, { Location: '/privacy.html' });
      res.end();
    };
    const install = async (client, expectedEmail) => {
      const user = identity(await client.auth.getUser());
      if (expectedEmail && user.email.toLowerCase() !== expectedEmail)
        throw Error();
      if (
        sessions.size >= 2000 ||
        checked(await client.rpc('bl_session_owner')) !== user.id
      )
        throw Error();
      const id = opaque(),
        binding = opaque();
      sessions.delete(sid);
      sessions.set(id, {
        uid: user.id,
        binding,
        client,
        until: Date.now() + 30 * minute,
      });
      res.setHeader('Set-Cookie', cookie(sessionName, id, 1800));
    };
    try {
      if (
        [sessionName, flowName].some(
          (name) =>
            req.headers.cookie
              ?.split(/; */)
              .filter((v) => v.startsWith(name + '=')).length > 1,
        )
      )
        return send(403);
      if (!/^\/api\/account\/[a-z-]+(?:\?[^#]*)?$/.test(req.url))
        return send(403);
      const path = new URL(req.url, origin);
      const ip = req.socket.remoteAddress;
      if (req.method === 'GET' && path.pathname === callback) {
        if (!limit('callback:' + ip, 20)) return send(429);
        const key = getCookie(req, flowName),
          flow = flows.get(key);
        flows.delete(key);
        res.setHeader('Set-Cookie', cookie(flowName, '', 0));
        try {
          const code = path.searchParams.get('code');
          if (
            !flow ||
            flow.sid !== sid ||
            flow.until <= Date.now() ||
            !code ||
            code.length > 512 ||
            [...path.searchParams.keys()].join() !== 'code'
          )
            return back();
          checked(await flow.client.auth.exchangeCodeForSession(code));
          if (flow.until <= Date.now()) return back();
          await install(flow.client);
        } catch {}
        return back();
      }
      if (
        req.method !== 'POST' ||
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json' ||
        !/^\/api\/account\/[a-z-]+$/.test(req.url)
      )
        return send(403);
      const action = path.pathname.split('/').pop();

      if (
        [
          'signup',
          'login',
          'verify',
          'forgot',
          'reset',
          'google',
          'challenge',
          'delete',
        ].includes(action)
      ) {
        if (!limit('auth:' + ip, 20)) return send(429);
      } else if (action !== 'logout' && !limit('api:' + ip, 180))
        return send(429);
      // Allow a valid session to close even when other buckets are full.
      if (action === 'logout' && !sessions.has(sid)) return send(401);
      const x = await body(req);
      if (
        ['login', 'signup', 'google', 'verify', 'reset', 'forgot'].includes(
          action,
        ) &&
        sessions.get(sid)?.until > Date.now()
      )
        return send(409);
      if (action === 'google') {
        if (flows.size >= 500) return send(429);
        const client = provider.create();
        const result = checked(
          await client.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: origin + callback,
              skipBrowserRedirect: true,
            },
          }),
        );
        const target = new URL(result.url);
        if (
          target.origin !== provider.url ||
          target.username ||
          target.password ||
          target.hash ||
          [...target.searchParams].length !== 4 ||
          [
            'redirect_to',
            'provider',
            'code_challenge',
            'code_challenge_method',
          ].some((k) => target.searchParams.getAll(k).length !== 1) ||
          !/^[A-Za-z0-9_-]{43}$/.test(
            target.searchParams.get('code_challenge'),
          ) ||
          target.pathname !== '/auth/v1/authorize' ||
          target.searchParams.get('redirect_to') !== origin + callback ||
          target.searchParams.get('provider') !== 'google' ||
          target.searchParams.get('code_challenge_method')?.toLowerCase() !==
            's256'
        )
          throw Error();
        const key = opaque();
        flows.set(key, { client, sid, until: Date.now() + 5 * minute });
        res.setHeader('Set-Cookie', cookie(flowName, key, 300));
        return ok({ url: target.href });
      }
      const validCode = typeof x.code === 'string' && /^\d{6,10}$/.test(x.code);
      if (['signup', 'login', 'verify', 'forgot', 'reset'].includes(action)) {
        if (
          typeof x.email !== 'string' ||
          x.email.length > 254 ||
          !/^[^@\s,<>;]+@[^@\s,<>;]+\.[^@\s,<>;]+$/.test(x.email)
        )
          throw Error();
        const email = x.email.trim().toLowerCase(),
          password = x.password;
        if (
          ['signup', 'reset', 'login'].includes(action) &&
          (typeof password !== 'string' ||
            !password ||
            password.length > 256 ||
            (action !== 'login' && password.length < 12))
        )
          throw Error();
        const bucket = bucketId(email);
        if (action === 'signup' || action === 'forgot') {
          if (!limit('mail:' + bucket, 3)) return ok();
        } else if (!limit('credentials:' + bucket, 8)) return send(429);
        const client = provider.create(),
          auth = client.auth;
        if (action === 'signup' || action === 'forgot') {
          // Never forward provider errors or registration status.
          try {
            if (action === 'signup') await auth.signUp({ email, password });
            else await auth.resetPasswordForEmail(email);
          } catch {}
          return ok();
        }
        if (action === 'login')
          checked(await auth.signInWithPassword({ email, password }));
        else {
          if (!validCode) throw Error();
          checked(
            await auth.verifyOtp({
              email,
              token: x.code,
              type: action === 'reset' ? 'recovery' : 'signup',
            }),
          );
          if (action === 'reset') {
            const user = identity(await auth.getUser());
            if (user.email.toLowerCase() !== email) throw Error();
            checked(await auth.updateUser({ password }));
            invalidate(user.id);
            checked(await auth.signOut({ scope: 'global' }));
            return ok();
          }
        }
        await install(client, email);
        return ok();
      }
      const s = sessions.get(sid);
      if (!s || s.until <= Date.now()) {
        sessions.delete(sid);
        return send(401);
      }
      const { client, uid, binding } = s;
      if (action !== 'status' && x.binding !== binding) return send(403);
      if (action === 'logout') {
        sessions.delete(sid);
        res.setHeader('Set-Cookie', cookie(sessionName, '', 0));
        checked(await client.auth.signOut({ scope: 'local' }));
        return ok();
      }
      const user = identity(await client.auth.getUser());
      const current = () => sessions.get(sid) === s && s.until > Date.now();
      if (user.id !== uid || !current()) return send(401);
      const owner = checked(await client.rpc('bl_session_owner'));
      if (owner !== uid || !current()) {
        sessions.delete(sid);
        return send(401);
      }
      if (action === 'status') {
        const consent = checked(
          await client.from('bl_consent').select('granted_at').eq('owner', uid),
        );
        if (!current()) return send(401);
        return ok({
          binding,
          email: user.email,
          consent: !!consent.length,
          expires: s.until,
        });
      }
      if (action === 'others') {
        checked(await client.auth.signOut({ scope: 'others' }));
        invalidate(uid, sid);
        return ok();
      }
      if (action === 'challenge') {
        if (typeof sendDeletion !== 'function') return send(503);
        if (!limit('challenge:' + uid, 3)) return send(429);
        const code = 'D-' + randomBytes(12).toString('base64url');
        const challenge = {
          digest: proofDigest(binding, code),
          email: user.email,
          until: Math.min(s.until, Date.now() + 5 * minute),
          attempts: 0,
          ready: false,
        };
        // Replace immediately, including if the new delivery fails.
        s.challenge = challenge;
        await sendDeletion(
          user.email,
          code,
          ['es', 'en', 'pt'].includes(x.lang) ? x.lang : 'es',
        );
        if (
          !current() ||
          s.challenge !== challenge ||
          Date.now() >= challenge.until
        )
          return send(401);
        challenge.ready = true;
        return ok();
      }
      if (action === 'delete') {
        const challenge = s.challenge;
        if (
          !challenge?.ready ||
          challenge.until <= Date.now() ||
          challenge.email !== user.email ||
          x.confirm !== true
        )
          throw Error();
        if (!limit('proof:' + uid, 5) || challenge.attempts >= 5)
          return send(429);
        challenge.attempts++;
        if (
          typeof x.code !== 'string' ||
          !/^D-[A-Za-z0-9_-]{16}$/.test(x.code) ||
          !timingSafeEqual(challenge.digest, proofDigest(binding, x.code))
        )
          throw Error();
        // Consume before I/O. Require a new sign-in even if the provider fails.
        invalidate(uid);
        res.setHeader('Set-Cookie', cookie(sessionName, '', 0));
        try {
          checked(await provider.deleteVerified(uid));
        } catch {
          return send(401);
        }
        invalidate(uid);
        return ok();
      }
      if (action === 'consent') {
        if (x.enabled === true)
          checked(
            await client
              .from('bl_consent')
              .upsert({ owner: uid }, { ignoreDuplicates: true }),
          );
        else if (x.enabled === false)
          checked(await client.from('bl_consent').delete().eq('owner', uid));
        else throw Error();
        return ok();
      }
      if (action === 'sync') {
        if (
          x.confirm !== true ||
          Object.keys(x).some(
            (k) => !['binding', 'steps', 'confirm'].includes(k),
          ) ||
          !Array.isArray(x.steps) ||
          x.steps.length > 90 ||
          !x.steps.every((i) => Number.isInteger(i) && i >= 1 && i <= 90)
        )
          throw Error();
        const consent = checked(
          await client.from('bl_consent').select('granted_at').eq('owner', uid),
        );
        if (!current() || !consent.length) return send(403);
        const rows = [...new Set(x.steps)].map((step) => ({
          owner: uid,
          step,
        }));
        if (rows.length)
          checked(
            await client
              .from('bl_steps')
              .upsert(rows, { ignoreDuplicates: true }),
          );
        return ok();
      }
      if (action === 'export') {
        const rows = checked(
          await client.from('bl_steps').select('step').eq('owner', uid),
        );
        const consent = checked(
          await client.from('bl_consent').select('granted_at').eq('owner', uid),
        );
        if (!current()) return send(401);
        return ok({
          email: user.email,
          steps: rows.map((r) => r.step),
          consent: consent[0]?.granted_at ?? null,
        });
      }
      if (action === 'erase' && x.confirm === true) {
        if (checked(await client.rpc('bl_erase_progress')) !== true)
          throw Error();
        return ok();
      }
      return send(400);
    } catch {
      return send(400);
    }
  });
  server.on('close', () => clearInterval(timer));
  return server;
}
