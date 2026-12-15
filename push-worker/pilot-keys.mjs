// Never print secrets, connect to Cloudflare or replace an existing key pair.
import { createECDH, randomBytes } from 'node:crypto';
import { writeFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, dirname, resolve, sep, basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function generatePilotKeys() {
  const key = createECDH('prime256v1');
  const publicKey = key.generateKeys().toString('base64url');
  const privateKey = Buffer.from(
    key.getPrivateKey('hex').padStart(64, '0'),
    'hex',
  ).toString('base64url');
  return {
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    RATE_SECRET: randomBytes(32).toString('base64url'),
    PILOT_CODE: randomBytes(32).toString('base64url'),
  };
}

export function saveNewKeys(path) {
  const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
  if (
    process.platform === 'win32' ||
    !isAbsolute(path) ||
    !path.endsWith('.json')
  )
    throw Error('Use a private external path');
  const folder = realpathSync(dirname(path));
  if (folder === root || folder.startsWith(root + sep))
    throw Error('Outside checkout only');
  const info = statSync(folder);
  if (
    !info.isDirectory() ||
    info.uid !== process.getuid() ||
    (info.mode & 0o077) !== 0
  )
    throw Error('Choose an owner-only directory');
  writeFileSync(
    join(folder, basename(path)),
    JSON.stringify(generatePilotKeys()),
    {
      mode: 0o600,
      flag: 'wx',
    },
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    if (process.argv.length !== 4 || process.argv[2] !== '--new-private-file')
      throw Error();
    saveNewKeys(process.argv[3]);
    console.log('Private file created. Do not share, commit or overwrite it.');
  } catch {
    console.error(
      'No key export confirmed. Check the private path and instructions in docs/phone-pilot.md.',
    );
    process.exitCode = 1;
  }
}
