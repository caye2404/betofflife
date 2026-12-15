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
      if (state.offline === path && init.method === 'DELETE')
        throw Error('offline');
      const bad = () =>
        Response.json({ message: 'private detail ' + email }, { status: 400 });
      const session = (verifiedUser = user) =>
        Response.json({
          access_token: 'a.b.c',
          refresh_token: 'private-refresh',
          expires_in: 3600,
          user: verifiedUser,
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
      if (path === '/auth/v1/user') {
        if (init.method === 'PUT') state.passwordChanged = true;
        return Response.json(user);
      }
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
        if (init.method === 'DELETE') {
          state.deleted = true;
          state.adminDeletes = (state.adminDeletes || 0) + 1;
        }
        return Response.json({ user });
      }
      if (path === '/rest/v1/rpc/bl_session_owner')
        return Response.json(state.revoked ? null : user.id);
      if (path === '/rest/v1/rpc/bl_erase_progress') {
        state.consent = false;
        state.steps.clear();
        return Response.json(true);
      }
      if (path === '/rest/v1/bl_consent') {
        if (init.method !== 'GET') state.consent = init.method === 'POST';
        return Response.json(state.consent ? [{ granted_at: 'today' }] : []);
      }
      if (path === '/rest/v1/bl_steps') {
        if (state.readStarted && init.method === 'GET') {
          state.readStarted();
          await state.continueRead;
        }
        if (init.method === 'POST')
          for (const row of body) state.steps.add(row.step);
        if (init.method === 'DELETE') state.steps.clear();
        return Response.json([...state.steps].map((step) => ({ step })));
      }
      return bad();
    },
  });
  const server = gateway(origin, providerMock, async (addr, value, lang) => {
    if (state.deliveryFails) throw Error();
    state.sent = { addr, value, lang };
  });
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
  assert.equal(s.sent.addr, email);
  assert.equal((await act('delete', { code, confirm: true })).status, 400);
  assert.equal(
    (await act('delete', { code: '000000', confirm: true })).status,
    400,
  );
  assert.ok(!s.deleted);
  assert.equal(
    (await act('delete', { code: s.sent.value, confirm: true })).status,
    200,
  );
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
test('per-email mail and credential limits, separate logout and minute renewal', async (t) => {
  const s = await setup(t),
    { call } = s;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 5; i++) {
    const r = await call(i % 2 ? 'forgot' : 'signup', {
      email: i % 2 ? email.toUpperCase() : email,
      password,
    });
    assert.deepEqual(r.data, { ok: true });
  }
  assert.equal(s.calls.length, 3);
  const { cookie } = await call('login', { email, password });
  const { binding } = (await call('status', {}, cookie)).data;
  for (let i = 0; i < 7; i++)
    assert.equal(
      (await call('login', { email: email.toUpperCase(), password: 'wrong' }))
        .status,
      400,
    );
  assert.equal((await call('login', { email, password })).status, 429);
  assert.equal(
    (await call('login', { email: 'second@example.test', password: 'wrong' }))
      .status,
    400,
  );
  assert.equal((await call('logout', { binding }, cookie)).status, 200);
  t.mock.timers.tick(60001);
  assert.equal((await call('login', { email, password })).status, 200);
});
test('a changed email, expired proof and expired session cannot authorize deletion', async (t) => {
  const s = await setup(t),
    { call } = s;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { cookie } = await call('login', { email, password });
  const { binding } = (await call('status', {}, cookie)).data;
  const act = (action) =>
    call(action, { binding, confirm: true, code: s.sent?.value }, cookie);
  assert.equal((await act('challenge')).status, 200);
  s.user.email = 'changed@example.test';
  assert.equal((await act('delete')).status, 400);
  s.user.email = email;
  t.mock.timers.tick(300001);
  assert.equal((await act('delete')).status, 400);
  assert.ok(!s.calls.some((p) => p.startsWith('/auth/v1/admin/')));
  t.mock.timers.tick(1500000);
  assert.equal((await act('status')).status, 401);
});
test('bounded OTP challenges and proofs; OAuth rejects ambiguous and expired callbacks', async (t) => {
  const s = await setup(t),
    { call } = s;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  assert.throws(() => gateway('https://caye2404.github.io.', {}));
  const { cookie } = await call('login', { email, password });
  const { binding } = (await call('status', {}, cookie)).data;
  for (let i = 0; i < 4; i++)
    assert.equal(
      (await call('challenge', { binding }, cookie)).status,
      i === 3 ? 429 : 200,
    );
  for (let i = 0; i < 6; i++)
    assert.equal(
      (await call('delete', { binding, code: '000000', confirm: true }, cookie))
        .status,
      i === 5 ? 429 : 400,
    );
  assert.equal(s.calls.filter((p) => p === '/auth/v1/verify').length, 0);
  const flow = await call('google');
  await call('callback?code=once&code=other', {}, flow.cookie);
  await call('callback?code=once', {}, flow.cookie);
  const stale = await call('google');
  t.mock.timers.tick(300001);
  await call('callback?code=once', {}, stale.cookie);
  assert.ok(!s.verifier);
});

test('a late Google callback cannot replace the account opened in another tab', async (t) => {
  const state = await setup(t);
  const google = await state.call('google');
  const { cookie } = await state.call('login', { email, password });
  const callback = await state.call(
    'callback?code=once',
    {},
    google.cookie + '; ' + cookie,
  );
  assert.equal(callback.status, 303);
  assert.doesNotMatch(callback.cookie, /__Host-bl-session/);
  assert.ok(!state.verifier);
  assert.equal((await state.call('status', {}, cookie)).status, 200);
});

test('verification and recovery reject a provider response for the wrong email', async (t) => {
  const state = await setup(t);
  state.user.email = 'other@example.test';
  for (const action of ['login', 'verify', 'reset']) {
    const response = await state.call(action, { email, password, code });
    assert.equal(response.status, 400);
    assert.ok(!response.cookie);
    assert.deepEqual(response.data, { ok: false });
  }
  assert.ok(!state.passwordChanged);
});

test(
  'logout invalidates an export while its database request is still pending',
  { timeout: 6000 },
  async (t) => {
    const state = await setup(t);
    const { cookie } = await state.call('login', { email, password });
    const { binding } = (await state.call('status', {}, cookie)).data;
    const read = new Promise((resolve) => {
      state.readStarted = resolve;
    });
    let resume;
    state.continueRead = new Promise((resolve) => {
      resume = resolve;
    });
    const result = state.call('export', { binding }, cookie);
    await read;
    try {
      assert.equal(
        (await state.call('logout', { binding }, cookie)).status,
        200,
      );
    } finally {
      resume();
    }
    const response = await result;
    assert.equal(response.status, 401);
    assert.deepEqual(response.data, { ok: false });
  },
);

test('deletion proof is bound to one session, replaced on resend and spent before admin call', async (t) => {
  const s = await setup(t);
  const start = async () => {
    const { cookie } = await s.call('login', { email, password });
    const { binding } = (await s.call('status', {}, cookie)).data;
    return (action, x = {}) => s.call(action, { binding, ...x }, cookie);
  };
  const a = await start(),
    b = await start();
  await a('challenge', { lang: 'pt' });
  assert.equal(s.sent.lang, 'pt');
  const old = s.sent.value;
  await a('challenge', { lang: 'en' });
  const current = s.sent.value;
  await b('challenge');
  const del = (act, value) => act('delete', { confirm: true, code: value });
  assert.equal((await del(a, old)).status, 400);
  assert.equal((await del(b, current)).status, 400);
  assert.equal((await del(a, code)).status, 400);
  assert.equal((await a('delete', { code: current })).status, 400);
  const attempts = await Promise.all([del(a, current), del(a, current)]);
  assert.equal(attempts.filter((r) => r.status === 200).length, 1);
  // The SDK reads the account once before issuing its DELETE.
  assert.equal(s.adminDeletes, 1);
  assert.equal((await b('status')).status, 401);
});
test('mail errors, database revocation and ambiguous cookies fail closed', async (t) => {
  const s = await setup(t);
  const { cookie } = await s.call('login', { email, password });
  const { binding } = (await s.call('status', {}, cookie)).data;
  assert.equal(
    (await s.call('status', {}, cookie + '; ' + cookie)).status,
    403,
  );
  await s.call('challenge', { binding }, cookie);
  const previous = s.sent.value;
  s.deliveryFails = true;
  assert.equal((await s.call('challenge', { binding }, cookie)).status, 400);
  assert.equal(
    (await s.call('delete', { binding, confirm: true, code: previous }, cookie))
      .status,
    400,
  );
  assert.ok(!s.deleted);
  s.revoked = true;
  assert.equal((await s.call('export', { binding }, cookie)).status, 401);
  s.revoked = false;
  assert.equal((await s.call('status', {}, cookie)).status, 401);
});
test('no web session after recovery and no extra fields on the cloud progress contract', async (t) => {
  const state = await setup(t);
  const response = await state.call('reset', { email, password, code });
  assert.equal(response.status, 200);
  assert.ok(!response.cookie);
  const { cookie } = await state.call('login', { email, password });
  const { binding } = (await state.call('status', {}, cookie)).data;
  await state.call('consent', { binding, enabled: true }, cookie);
  for (const field of ['owner', 'journal', 'notes', 'budget', 'subscription']) {
    assert.equal(
      (
        await state.call(
          'sync',
          { binding, steps: [1], confirm: true, [field]: 'synthetic-only' },
          cookie,
        )
      ).status,
      400,
    );
  }
  assert.equal(state.steps.size, 0);
  assert.equal((await state.call('google', {}, cookie)).status, 409);
  assert.equal(
    (await state.call('reset', { email, password, code }, cookie)).status,
    409,
  );
});
test('invalid origins, stale OAuth flows and expired browser sessions cannot create fresh authority', async (t) => {
  const s = await setup(t);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (const from of ['null', origin + '.example.test', 'http://bl.test']) {
    assert.equal((await s.call('forgot', { email }, '', from)).status, 403);
  }
  assert.equal(s.calls.length, 0);
  const { cookie } = await s.call('login', { email, password });
  const { binding } = (await s.call('status', {}, cookie)).data;
  t.mock.timers.tick(30 * 60000);
  for (const action of ['status', 'export', 'sync', 'challenge', 'delete'])
    assert.equal(
      (await s.call(action, { binding, confirm: true }, cookie)).status,
      401,
    );
  assert.ok(!s.sent);
  assert.ok(!s.deleted);
});

test('an unrelated session binding cannot read or delete, and a revoked cookie cannot be reused', async (t) => {
  const s = await setup(t);
  const a = await s.call('login', { email, password });
  const b = await s.call('login', { email, password });
  const binding = (await s.call('status', {}, a.cookie)).data.binding;
  for (const action of ['export', 'erase', 'challenge', 'delete', 'others']) {
    assert.equal(
      (await s.call(action, { binding, confirm: true }, b.cookie)).status,
      403,
    );
  }
  assert.ok(!s.sent && !s.deleted);
  assert.equal((await s.call('logout', { binding }, a.cookie)).status, 200);
  for (const action of ['status', 'export', 'challenge', 'erase', 'delete']) {
    assert.equal(
      (await s.call(action, { binding, confirm: true }, a.cookie)).status,
      401,
    );
  }
  assert.equal((await s.call('status', {}, b.cookie)).status, 200);
});
test('an interrupted deletion consumes the proof and closes all local sessions', async (t) => {
  const s = await setup(t);
  const { cookie } = await s.call('login', { email, password });
  const other = await s.call('login', { email, password });
  const { binding } = (await s.call('status', {}, cookie)).data;
  assert.equal((await s.call('challenge', { binding }, cookie)).status, 200);
  const proof = { binding, code: s.sent.value, confirm: true };
  s.offline = '/auth/v1/admin/users/' + s.user.id;
  assert.equal((await s.call('delete', proof, cookie)).status, 401);
  s.offline = '';
  assert.equal((await s.call('delete', proof, cookie)).status, 401);
  assert.equal((await s.call('status', {}, other.cookie)).status, 401);
  assert.ok(!s.deleted);
});
test('case changes and alternating recovery and signup share one mail allowance', async (t) => {
  const s = await setup(t);
  for (let i = 0; i < 9; i++) {
    const result = await s.call(i % 2 ? 'signup' : 'forgot', {
      email: i % 2 ? email : email.toUpperCase(),
      password,
    });
    assert.deepEqual(result.data, { ok: true });
  }
  assert.equal(
    s.calls.filter((p) => p === '/auth/v1/recover' || p === '/auth/v1/signup')
      .length,
    3,
  );
});
