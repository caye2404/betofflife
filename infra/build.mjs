import { readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (name) => {
  assert.match(name, /^[a-z0-9-]+\.(js|html|css|webmanifest|png|svg|txt)$/);
  assert.ok(lstatSync(join(root, name)).isFile());
  return readFileSync(join(root, name));
};

// Extract only the two trusted, versioned legacy scripts at build time.
// No runtime eval, third-party scripts, or wildcard directory copy.
function externalize(name, html, files) {
  const bindings = [];
  html = html.replace(
    / on(click|input|change)="([^"]+)"/g,
    (_, event, code) => {
      const index = bindings.length;
      bindings.push(
        `document.querySelector('[data-bl-event="${index}"]').addEventListener('${event}',function(event){${code}});`,
      );
      return ' data-bl-event="' + index + '"';
    },
  );
  const script = name.replace('.html', '-legacy.js');
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (_, code) => {
    assert.ok(
      ['global.html', 'advanced.html'].includes(name) && !files.has(script),
    );
    files.set(script, code + '\n;' + bindings.join('\n'));
    return '<script src="' + script + '"></script>';
  });
  assert.ok(!bindings.length || files.has(script));
  assert.doesNotMatch(
    html,
    /\son\w+\s*=|<script(?! src="[-a-z0-9]+\.js"><\/script>)/i,
  );
  return html;
}

export function build(
  out,
  { project = null, push = null, sponsor = false } = {},
) {
  assert.ok(!project || /^[a-z0-9]{20}$/.test(project));
  assert.ok(
    !push || /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(push),
  );
  const files = new Map();
  let sw = read('sw.js').toString();
  const list = sw.match(/const FILES=\[([^\]]+)\]/)[1];
  for (const [, name] of list.matchAll(/'\.\/([^']+)'/g)) {
    let content = read(name);
    if (name.endsWith('.html'))
      content = externalize(name, content.toString(), files);
    files.set(name, content);
  }
  assert.ok(files.get('privacy.html').includes('data-accounts="off"'));
  assert.ok(
    files.get('push-config.js').toString().includes('BETOFFLIFE_PUSH_URL=null'),
  );
  if (project)
    files.set(
      'privacy.html',
      files
        .get('privacy.html')
        .replace('data-accounts="off"', 'data-accounts="' + project + '"'),
    );
  if (push)
    files.set(
      'push-config.js',
      'window.BETOFFLIFE_PUSH_URL=' + JSON.stringify(push) + ';',
    );
  if (sponsor) {
    files.set(
      'install.html',
      files
        .get('install.html')
        .replace(
          '</main>',
          '<footer><a id="supportProject" href="https://github.com/sponsors/caye2404" rel="noopener noreferrer" referrerpolicy="no-referrer" target="_blank" hidden>GitHub Sponsors</a></footer></main>',
        ),
    );
    files.set(
      'install.js',
      files.get('install.js').toString() +
        `
;(()=>{const link=document.getElementById('supportProject');function render(){
 link.textContent=({es:'Apoyo voluntario',en:'Optional support',pt:'Apoio voluntário'})[document.documentElement.lang]+' · GitHub Sponsors';
 link.hidden=false;
}render();new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})})();`,
    );
  }
  const csp =
    "default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'" +
    (push ? ' ' + push : '');
  files.set(
    '_headers',
    `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  X-Frame-Options: DENY
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-cache
  ! Access-Control-Allow-Origin
`,
  );
  files.set(
    '404.html',
    '<!doctype html><meta charset="utf-8"><title>404</title><a href="/">BetOffLife</a>',
  );
  const assets = [...files.keys()]
    .filter((k) => !['_headers', '404.html'].includes(k))
    .map((k) => './' + k);
  sw = sw
    .replace(
      'const FILES=[' + list + ']',
      'const FILES=' + JSON.stringify(assets),
    )
    .replace('const CLEAN_URLS=false', 'const CLEAN_URLS=true');
  const hash = createHash('sha256').update(sw);
  for (const [name, content] of files) hash.update(name).update(content);
  const version = hash.digest('hex').slice(0, 20);
  files.set(
    'sw.js',
    sw.replace(
      /const CACHE='[^']+'/,
      "const CACHE='betofflife-shell-pages-" + version + "'",
    ),
  );
  mkdirSync(out); // Fail on reuse so old files can never leak into the bundle.
  for (const [name, content] of files)
    writeFileSync(join(out, name), content, { flag: 'wx' });
  return { version, files: [...files.keys()] };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [out, profile = 'public'] = process.argv.slice(2);
  assert.ok(out && ['public', 'lab'].includes(profile));
  const lab = profile === 'lab';
  const { version, files } = build(resolve(out), {
    project: lab ? process.env.BL_PROJECT : null,
    push: lab ? process.env.BL_PUSH_ORIGIN : null,
    sponsor: process.env.BL_SPONSORS_APPROVED === 'yes',
  });
  console.log(profile, version, files.length, 'files');
}
