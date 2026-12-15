import { SignJWT } from 'jose';
import nodemailer from 'nodemailer';
import { deletionMail } from '../deletion-mail.mjs';
import { provider } from '../provider.mjs';
import { gateway } from '../gateway.mjs';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
const jwtKey = process.env.BL_FIXTURE_KEY;
if (!/^[a-f0-9]{64}$/.test(jwtKey)) throw Error('Disposable runner required');
const admin = await new SignJWT({ role: 'service_role' })
  .setProtectedHeader({ alg: 'HS256' })
  .setIssuedAt()
  .setExpirationTime('5m')
  .sign(new TextEncoder().encode(jwtKey));
const origin = 'https://betofflife-test.localhost:9443';
const mail = 'http://mailbox:8025/api/v1';
const smtp = nodemailer.createTransport({
  host: 'mailbox',
  port: 1025,
  ignoreTLS: true,
});
const adapter = provider({
  project: 'a'.repeat(20),
  publishable: 'sb_publishable_fixture',
  secret: 'sb_secret_fixture',
  transport: async (url, init) => {
    const u = new URL(url);
    const headers = new Headers(init.headers);
    if (headers.get('authorization') === 'Bearer sb_secret_fixture')
      headers.set('authorization', 'Bearer ' + admin);
    const host = u.pathname.startsWith('/auth/v1/')
      ? 'http://auth:9999'
      : 'http://rest:3000';
    const path = u.pathname.replace(/^\/(auth|rest)\/v1/, '');
    return fetch(host + path + u.search, {
      ...init,
      headers,
      redirect: 'error',
    });
  },
});
const server = gateway(
  origin,
  adapter,
  deletionMail(smtp, 'support@example.test'),
);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
let stage = 'start';
async function call(action, data = {}, session = {}, status = 200) {
  stage = action + ' ' + status;
  const response = await fetch(
    'http://127.0.0.1:' + server.address().port + '/api/account/' + action,
    {
      method: 'POST',
      headers: {
        origin,
        'content-type': 'application/json',
        cookie: session.cookie || '',
      },
      body: JSON.stringify({ ...data, binding: session.binding }),
    },
  );
  stage += ' received ' + response.status;
  assert.equal(response.status, status);
  const body = await response.json();
  return { ...body, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const seen = new Set();
async function otp(email, proof = false) {
  stage = 'local inbox';
  for (let i = 0; i < 30; i++) {
    const messages = (await (await fetch(mail + '/messages')).json()).messages;
    const m = messages.find(
      (m) => !seen.has(m.ID) && m.To[0].Address === email,
    );
    if (m) {
      seen.add(m.ID);
      const body = await (await fetch(mail + '/message/' + m.ID)).json();
      const match = body.Text.match(
        proof ? /D-[A-Za-z0-9_-]{16}/ : /Code (\d{6,10})/,
      );
      stage = 'code-only email template';
      assert.ok(match && !body.Text.includes('http'));
      return match[proof ? 0 : 1];
    }
    await delay(150);
  }
  throw Error();
}
async function bind(session) {
  const { binding } = await call('status', {}, session);
  return { ...session, binding };
}
const password = randomBytes(20).toString('hex');
async function enroll(email) {
  await call('signup', { email, password });
  const code = await otp(email);
  await call('login', { email, password }, {}, 400);
  const session = await call('verify', { email, code });
  await call('verify', { email, code }, {}, 400);
  return bind(session);
}
try {
  const email = 'first@example.test',
    second = 'second@example.test';
  const a = await enroll(email),
    b = await enroll(second);
  console.log(
    'Two verified users, unconfirmed login blocked, signup codes single-use',
  );
  await call('sync', { confirm: true, steps: [1] }, a, 403);
  for (const [session, steps] of [
    [a, [1, 2]],
    [b, [3]],
  ]) {
    await call('consent', { enabled: true }, session);
    await call('sync', { steps, confirm: true }, session);
  }
  for (const action of ['export', 'erase', 'challenge', 'delete', 'sync']) {
    await call(
      action,
      { confirm: true, steps: [90] },
      { ...b, binding: a.binding },
      403,
    );
    await call(
      action,
      { confirm: true, steps: [90] },
      { ...a, binding: b.binding },
      403,
    );
  }
  assert.deepEqual((await call('export', {}, a)).steps.sort(), [1, 2]);
  assert.deepEqual((await call('export', {}, b)).steps, [3]);
  await call('erase', { confirm: true }, b);
  assert.deepEqual((await call('export', {}, b)).steps, []);
  assert.deepEqual((await call('export', {}, a)).steps.sort(), [1, 2]);
  console.log('Consent, isolated progress, stale tab rejected, atomic erase');
  await call('logout', {}, b);
  await call('status', {}, b, 401);
  const replacement = await bind(
    await call('login', { email: second, password }),
  );
  // Both synthetic people use one loopback IP. Respect the real 20/minute
  // authentication budget rather than weakening it for this longer exercise.
  await delay(61000);
  await call('forgot', { email });
  const code = await otp(email);
  const next = randomBytes(20).toString('hex');
  await call('reset', { email, code, password: next });
  await call('status', {}, a, 401);
  await call('reset', { email, code, password: next }, {}, 400);
  await call('login', { email, password }, {}, 400);
  const fresh = await bind(await call('login', { email, password: next }));
  console.log('Recovery, replay rejection, old password and session rejected');
  await call('challenge', { lang: 'pt' }, fresh);
  const proof = await otp(email, true);
  await call('delete', { code: proof, confirm: true }, replacement, 400);
  await call('delete', { code, confirm: true }, fresh, 400);
  await call('delete', { code: proof, confirm: true }, fresh);
  await call('status', {}, fresh, 401);
  await call('login', { email, password: next }, {}, 400);
  assert.equal((await call('status', {}, replacement)).email, second);
  console.log('Dedicated deletion proof and second account preserved');
  console.log('SUCCESS');
} catch {
  console.log('Failed during ' + stage);
} finally {
  server.close();
}
