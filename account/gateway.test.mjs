import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gateway } from './gateway.mjs';
import { provider } from './provider.mjs';
const origin = 'https://bl.test',
  email = 'synthetic@example.test',
  password = 'synthetic-password',
  code = '123456';
async function setup(t) {
  const user = {
    id: '00000000-0000-4000-8000-000000000001',
    email,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    user_metadata: {},
    app_metadata: {},
  };
  const state = { user, calls: [], consent: false, steps: new Set() };
  const providerMock = provider({
    project: 'a'.repeat(20),
    secret: 'sb_secret_test',
    publishable: 'sb_publishable_test',
    transport: async (url, init) => {
      const u = new URL(url),
        path = u.pathname,
        body = JSON.parse(init.body || '{}');
      state.calls.push(path);
      const bad = () =>
        Response.json({ message: 'private detail ' + email }, { status: 400 });
      const session = () =>
        Response.json({
          access_token: 'a.b.c',
          refresh_token: 'private-refresh',
          expires_in: 3600,
          user,
        });
      if (path === '/auth/v1/token') {
        if (body.auth_code) state.verifier = body.code_verifier;
        return body.password === password || body.auth_code === 'once'
          ? session()
          : bad();
      }
      if (path === '/auth/v1/verify') {
        state.type = body.type;
        return body.token === code ? session() : bad();
      }
      if (path === '/auth/v1/user') return Response.json(user);
      if (path === '/auth/v1/signup' || path === '/auth/v1/recover')
        return state.duplicate ? bad() : Response.json({ user });
      if (path === '/auth/v1/logout') {
        state.scope = u.searchParams.get('scope');
        return Response.json({});
      }
      if (path === '/auth/v1/otp') return Response.json({});
      if (
        path === '/auth/v1/admin/users/00000000-0000-4000-8000-000000000001'
      ) {
        state.deleted = init.method === 'DELETE';
        return Response.json({ user });
      }
      if (path === '/rest/v1/bl_consent') {
        if (init.method !== 'GET') state.consent = init.method === 'POST';
        return Response.json(state.consent ? [{ granted_at: 'today' }] : []);
      }
      if (path === '/rest/v1/bl_steps') {
        if (init.method === 'POST')
          for (const row of body) state.steps.add(row.step);
        if (init.method === 'DELETE') state.steps.clear();
        return Response.json([...state.steps].map((step) => ({ step })));
      }
      return bad();
    },
  });
  const server = gateway(origin, providerMock);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  state.call = async (action, x = {}, cookie = '', from = origin) => {
    const get = action.startsWith('callback');
    const response = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/account/' + action,
      {
        method: get ? 'GET' : 'POST',
        redirect: 'manual',
        headers: { origin: from, cookie, 'content-type': 'application/json' },
        body: get ? null : JSON.stringify(x),
      },
    );
    assert.match(response.headers.get('cache-control'), /no-store/);
    const raw = await response.text();
    assert.doesNotMatch(
      raw,
      /private-refresh|a\.b\.c|private detail|synthetic-password|sb_secret/,
    );
    return {
      status: response.status,
      h: response.headers,
      cookie: response.headers.get('set-cookie')?.split(';')[0],
      data: raw ? JSON.parse(raw) : null,
    };
  };
  return state;
}
test('SDK with synthetic provider: uniform responses, verification, password recovery, revocation', async (t) => {
  const s = await setup(t),
    { call } = s;
  const signup = await call('signup', { email, password });
  assert.equal(signup.status, 200);
  assert.ok(s.calls.includes('/auth/v1/signup'));
  s.duplicate = true;
  assert.deepEqual(
    (await call('signup', { email, password })).data,
    signup.data,
  );
  assert.deepEqual((await call('forgot', { email })).data, signup.data);
  assert.ok(s.calls.includes('/auth/v1/recover'));
  assert.equal((await call('verify', { email, code: '000000' })).status, 400);
  const verified = await call('verify', { email, code });
  assert.equal(verified.status, 200);
  assert.equal(s.type, 'signup');
  assert.match(verified.h.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  s.user.email_confirmed_at = null;
  assert.equal((await call('login', { email, password })).status, 400);
  s.user.email_confirmed_at = 'now';
  const session = await call('login', { email, password });
  assert.equal(session.status, 200);
  const { binding } = (await call('status', {}, session.cookie)).data;
  assert.equal((await call('others', { binding }, session.cookie)).status, 200);
  assert.equal(s.scope, 'others');
  assert.equal((await call('status', {}, verified.cookie)).status, 401);
  assert.equal((await call('reset', { email, password, code })).status, 200);
  assert.equal(s.type, 'recovery');
  assert.equal(s.scope, 'global');
  assert.equal((await call('status', {}, session.cookie)).status, 401);
});
test('Google SDK PKCE challenge matches single-use verifier and fixed callback', async (t) => {
  const s = await setup(t),
    g = await s.call('google', { next: 'https://bad.test' });
  assert.equal(g.status, 200);
  const target = new URL(g.data.url);
  assert.equal(
    target.searchParams.get('redirect_to'),
    origin + '/api/account/callback',
  );
  assert.equal(target.searchParams.get('provider'), 'google');
  const wrong = await s.call('callback?code=once', {}, '');
  assert.equal(wrong.h.get('location'), '/privacy.html');
  assert.ok(!s.verifier);
  const cb = await s.call('callback?code=once', {}, g.cookie);
  assert.equal(cb.h.get('location'), '/privacy.html');
  assert.match(cb.cookie, /^__Host-bl-session=/);
  assert.equal(
    createHash('sha256').update(s.verifier).digest('base64url'),
    target.searchParams.get('code_challenge'),
  );
  assert.doesNotMatch(
    (await s.call('callback?code=once', {}, g.cookie)).cookie,
    /session/,
  );
});
test('consent and erase are separate; confirmation and fresh email required for deletion', async (t) => {
  const s = await setup(t),
    { call } = s;
  const { cookie } = await call('login', { email, password });
  const { binding } = (await call('status', {}, cookie)).data;
  const act = (action, x = {}) => call(action, { binding, ...x }, cookie);
  assert.equal((await call('consent', { enabled: true }, cookie)).status, 403);
  assert.equal((await act('sync', { confirm: true, steps: [2] })).status, 403);
  await act('consent', { enabled: true });
  assert.equal(
    (await act('sync', { confirm: true, steps: [2, 2, 3] })).status,
    200,
  );
  assert.equal(
    (await act('sync', { confirm: true, steps: ['journal'] })).status,
    400,
  );
  await act('consent', { enabled: false });
  assert.deepEqual((await act('export')).data.steps, [2, 3]);
  await act('erase', { confirm: true });
  assert.equal(s.steps.size, 0);
  assert.equal((await act('delete', { code, confirm: true })).status, 400);
  await act('challenge');
  assert.ok(s.calls.includes('/auth/v1/otp'));
  assert.equal(
    (await act('delete', { code: '000000', confirm: true })).status,
    400,
  );
  assert.ok(!s.deleted);
  assert.equal((await act('delete', { code, confirm: true })).status, 200);
  assert.ok(s.deleted);
  assert.equal((await act('status')).status, 401);
});
test('cross-origin requests, logout, limits and shared hosting', async (t) => {
  const { call } = await setup(t);
  assert.throws(() => gateway('https://caye2404.github.io', {}));
  assert.equal(
    (await call('login', { email, password }, '', 'https://foreign.test'))
      .status,
    403,
  );
  const { cookie } = await call('login', { email, password });
  const { binding } = (await call('status', {}, cookie)).data;
  await call('logout', { binding }, cookie);
  assert.equal((await call('status', {}, cookie)).status, 401);
  for (let i = 0; i < 19; i++)
    await call('login', { email, password: 'wrong' });
  assert.equal((await call('login', { email, password })).status, 429);
});
