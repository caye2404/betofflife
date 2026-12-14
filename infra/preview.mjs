// Loopback-only Pages routing rehearsal. Never proxies, logs URLs or loads secrets.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const mime = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  webmanifest: 'application/manifest+json',
  png: 'image/png',
  svg: 'image/svg+xml',
  txt: 'text/plain',
};
export function preview(dir) {
  const headers = {};
  for (const line of readFileSync(join(dir, '_headers'), 'utf8').split('\n')) {
    const pair = line.match(/^  ([\w-]+): (.+)$/);
    if (pair) headers[pair[1]] = pair[2];
  }
  return createServer((req, res) => {
    const url = URL.parse(req.url, 'http://127.0.0.1');
    if (!url || url.origin !== 'http://127.0.0.1' || !req.url.startsWith('/')) {
      res.writeHead(400, headers);
      return res.end();
    }
    let name = url.pathname.slice(1) || 'index';
    if (!/^[-a-z0-9]+(?:\.[a-z]+)?$/.test(name) || req.method !== 'GET') {
      res.writeHead(404, headers);
      return res.end();
    }
    if (name.endsWith('.html')) {
      res.writeHead(308, {
        Location:
          '/' + (name === 'index.html' ? '' : name.slice(0, -5)) + url.search,
      });
      return res.end();
    }
    if (!name.includes('.')) name += '.html';
    try {
      const data = readFileSync(join(dir, name));
      res.writeHead(200, {
        ...headers,
        'Content-Type':
          mime[name.split('.').pop()] || 'application/octet-stream',
      });
      res.end(data);
    } catch {
      res.writeHead(404, headers);
      res.end();
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  preview(process.argv[2]).listen(8799, '127.0.0.1');
}
