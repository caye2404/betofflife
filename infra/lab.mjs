import { configuredMail } from '../account/deletion-mail.mjs';
// Private rehearsal only. The public Pages package never contains this server.
import { createServer } from 'node:https';
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
import { preview } from './preview.mjs';
import { gateway } from '../account/gateway.mjs';
import { provider } from '../account/provider.mjs';

export const origin = 'https://betofflife-test.localhost:9443';
const host = new URL(origin).host;
export function lab({ project, adapter, tls, sendDeletion }) {
  if (
    !/^[a-z0-9]{20}$/.test(project) ||
    adapter.url !== 'https://' + project + '.supabase.co'
  )
    throw Error('Project mismatch');
  const dir = join(mkdtempSync(join(tmpdir(), 'bl-lab-')), 'public');
  build(dir, { project });
  const web = preview(dir);
  const api = gateway(origin, adapter, sendDeletion);
  const server = createServer(
    {
      ...tls,
      minVersion: 'TLSv1.2',
      headersTimeout: 10000,
      requestTimeout: 15000,
      maxHeaderSize: 8192,
    },
    (req, res) => {
      if (
        req.headers.host !== host ||
        !/^\/(?!\/)/.test(req.url) ||
        req.url.includes('\\')
      ) {
        res.writeHead(400, { 'Cache-Control': 'no-store' });
        return res.end();
      }
      const target = req.url.startsWith('/api/') ? api : web;
      target.emit('request', req, res);
    },
  );
  server.once('close', () => api.emit('close'));
  return server;
}
function readExternal(path) {
  const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
  if (!path || !isAbsolute(path) || realpathSync(path).startsWith(root + sep))
    throw Error('External certificate or key required');
  return readFileSync(path);
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const {
    BL_PROJECT: project,
    BL_PUBLISHABLE: publishable,
    BL_SECRET: secret,
    BL_LAB_CERT,
    BL_LAB_KEY,
    BL_LAB_APPROVED,
  } = process.env;
  if (BL_LAB_APPROVED !== 'yes') throw Error('Private lab disabled');
  const tls = {
    cert: readExternal(BL_LAB_CERT),
    key: readExternal(BL_LAB_KEY),
  };
  lab({
    project,
    sendDeletion: configuredMail(process.env),
    adapter: provider({ project, publishable, secret }),
    tls,
  }).listen(9443, '127.0.0.1');
}
