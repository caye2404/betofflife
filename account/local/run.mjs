// Dedicated and ephemeral. No project URLs, dotenv, service keys or public ports.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const key = () => randomBytes(32).toString('hex');
const project = 'bltest' + key().slice(0, 14),
  dbKey = key(),
  jwtKey = key();
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  BL_FIXTURE_DB: dbKey,
  BL_FIXTURE_KEY: jwtKey,
  COMPOSE_DISABLE_ENV_FILE: '1',
};
const compose = (args, input) =>
  execFileSync(
    'docker',
    [
      'compose',
      '--env-file',
      '/dev/null',
      '-f',
      'compose.yaml',
      '-p',
      project,
      ...args,
    ],
    {
      cwd: fileURLToPath(new URL('.', import.meta.url)),
      env,
      input,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 150000,
    },
  ).trim();
const sql = (input) =>
  compose(
    [
      'exec',
      '-T',
      'db',
      'psql',
      '-X',
      '-tA',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'postgres',
    ],
    input,
  );
async function wait(fn) {
  for (let i = 0; i < 100; i++) {
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await delay(200);
  }
  throw Error('timeout');
}
let stage = 'isolation';
try {
  process.stdout.write('Starting disposable Supabase Auth test\n');
  assert.equal(compose(['ps', '-aq']), '');
  stage = 'PostgreSQL and mailbox';
  compose(['up', '-d', '--wait', 'db', 'templates', 'mailbox', 'runner']);
  stage = 'local role bootstrap';
  sql(`create role auth_admin login password '${dbKey}';
 create schema auth authorization auth_admin;
 alter role auth_admin set search_path=auth;
 create role authenticator login noinherit password '${dbKey}';
 create role anon nologin;
 create role authenticated nologin;
 grant anon,authenticated to authenticator;
 grant usage on schema auth to authenticated;`);
  stage = 'Auth startup';
  compose(['up', '-d', 'auth']);
  await wait(() =>
    compose([
      'exec',
      '-T',
      'templates',
      'wget',
      '-Y',
      'off',
      '-qO-',
      'http://auth:9999/health',
    ]),
  );
  console.log('Supabase Auth healthy');
  stage = 'migrations';
  const migrations = new URL('../../supabase/migrations/', import.meta.url);
  for (const name of readdirSync(migrations)
    .filter((n) => n.endsWith('.sql'))
    .sort())
    sql(readFileSync(new URL(name, migrations), 'utf8'));
  stage = 'privilege check';
  const check = readFileSync(
    new URL('../checks/permissions.sql', migrations),
    'utf8',
  );
  assert.equal(sql(check), 't');
  console.log('RLS, roles, grants and invoker functions checked');
  stage = 'PostgREST startup';
  compose(['up', '-d', 'rest']);
  await wait(() =>
    compose([
      'exec',
      '-T',
      'templates',
      'wget',
      '-Y',
      'off',
      '-qO-',
      'http://rest:3000/',
    ]),
  );
  stage = 'run isolated client';
  const files = [
    'local/exercise.mjs',
    'gateway.mjs',
    'provider.mjs',
    'deletion-mail.mjs',
    ...['@supabase', 'iceberg-js', 'tslib', 'nodemailer', 'jose'].map(
      (d) => 'node_modules/' + d,
    ),
  ];
  const tar = execFileSync('tar', ['cf', '-', ...files], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    maxBuffer: 30000000,
  });
  compose(['exec', '-T', 'runner', 'tar', 'xf', '-'], tar);
  const report = compose([
    'exec',
    '-T',
    'runner',
    'node',
    'local/exercise.mjs',
  ]);
  if (!report.endsWith('SUCCESS')) {
    const result = report.split('\n').at(-1);
    if (/^Failed during [a-z-]+ [0-9]{3} received [0-9]{3}$/.test(result))
      console.error(result);
    throw Error();
  }
  console.log(report);
  stage = 'database after account deletion';
  assert.equal(sql('select count(*) from auth.users;'), '1');
  assert.equal(sql('select count(*) from public.bl_steps;'), '0');
  assert.equal(sql('select count(*) from public.bl_consent;'), '0');
  console.log('Verified cascade and surviving account in PostgreSQL');
} catch {
  console.error('Local test failed at ' + stage);
  process.exitCode = 1;
} finally {
  if (stage !== 'isolation') {
    try {
      compose(['down', '--timeout', '3']);
    } catch {
      console.error('Review cleanup for disposable project ' + project);
      process.exitCode = 1;
    }
  }
}
