import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { request } from 'node:https';
import { lab, origin, checkTLS, labConfig } from '../infra/lab.mjs';
import { provider } from './provider.mjs';

test('loopback HTTPS lab binds the exact host, web package and SDK callback without contacting a provider', async (t) => {
  const project = 'a'.repeat(20);
  let outbound = 0;
  const adapter = provider({
    project,
    publishable: 'sb_publishable_synthetic',
    secret: 'sb_secret_synthetic',
    transport: async () => {
      outbound++;
      throw Error();
    },
  });
  assert.throws(() => lab({ project: 'b'.repeat(20), adapter }), /mismatch/);
  const { host, hostname } = new URL(origin);
  const { privateKey: key } = generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const cert = execFileSync(
    'sh',
    [
      '-c',
      'cat | openssl req -new -x509 -key /dev/stdin "$@"',
      'sh',
      '-days',
      '1',
      '-subj',
      '/CN=' + hostname,
      '-addext',
      'subjectAltName=DNS:' + hostname,
    ],
    { input: key },
  );
  checkTLS({ cert, key });
  assert.throws(() => checkTLS({ cert, key }, Date.now() + 2 * 86400000));
  assert.throws(() =>
    checkTLS({
      cert,
      key: generateKeyPairSync('ec', {
        namedCurve: 'prime256v1',
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      }).privateKey,
    }),
  );
  assert.throws(
    () => labConfig({ BL_ORIGIN: 'https://example.org' }),
    /origin/,
  );
  assert.throws(() => labConfig({ NODE_TLS_REJECT_UNAUTHORIZED: '0' }), /TLS/);
  const server = lab({ project, adapter, tls: { key, cert } });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  function read(path, method = 'GET', header = host) {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: server.address().port,
          servername: hostname,
          ca: cert,
          agent: false,
          method,
          path,
          headers: { host: header, origin, 'content-type': 'application/json' },
        },
        (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (v) => (body += v));
          res.on('end', () =>
            resolve({ code: res.statusCode, headers: res.headers, body }),
          );
        },
      );
      req.on('error', reject);
      req.end(method === 'POST' ? '{}' : undefined);
    });
  }
  const page = await read('/privacy');
  assert.equal(page.code, 200);
  assert.ok(page.body.includes('data-accounts="' + project + '"'));
  assert.doesNotMatch(page.body, /sb_secret|sb_publishable/);
  assert.match(page.headers['content-security-policy'], /script-src 'self';/);
  assert.equal((await read('/privacy', 'GET', 'other.localhost')).code, 400);
  assert.equal((await read('/account/provider.mjs')).code, 404);
  assert.equal((await read('/api/account/status', 'POST')).code, 401);
  const google = await read('/api/account/google', 'POST');
  assert.equal(google.code, 200);
  assert.match(google.headers['cache-control'], /no-store/);
  const target = new URL(JSON.parse(google.body).url);
  assert.equal(target.origin, adapter.url);
  assert.equal(
    target.searchParams.get('redirect_to'),
    origin + '/api/account/callback',
  );
  assert.match(
    google.headers['set-cookie'][0],
    /^__Host-bl-flow=.*HttpOnly; Secure; SameSite=Lax/,
  );
  const back = await read('/api/account/callback?error=denied');
  assert.equal(back.code, 303);
  assert.equal(back.headers.location, '/privacy.html');
  assert.equal(back.headers['referrer-policy'], 'no-referrer');
  assert.equal(outbound, 0);
});
