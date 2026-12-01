#!/usr/bin/env node
// Try a mod on this machine before it is published.
//
//   node serve.mjs <mod-folder>            check it, then serve it at http://localhost:4390
//   node serve.mjs <mod-folder> --check    check it and exit: 0 when it is ready to publish
//   node serve.mjs <mod-folder> --port 5000
//
// No dependencies. Two servers, so the mod is on a different origin from the
// page around it, exactly as it is inside vibFolio:
//
//   http://localhost:<port>      a stand-in for vibFolio: the frame, a sample
//                                builder's data, and vibFolio's confirm dialog
//   http://localhost:<port + 1>  the mod's own files, served under the same
//                                policy vibFolio's mod host uses
//
// The sample data is invented and nothing is sent anywhere — the mod talks to
// the page beside it and to nobody else. What the stand-in does not do is
// vibFolio's own parameter checks, which run for real once the mod is
// published; the check here is for the mistakes that stop a mod loading.

import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const policy = JSON.parse(await readFile(join(here, 'policy.json'), 'utf8'));

const args = process.argv.slice(2);
const folder = args.find((arg) => !arg.startsWith('--') && !/^\d+$/.test(arg));
const checkOnly = args.includes('--check');
const portAt = args.indexOf('--port');
const port = portAt >= 0 ? Number(args[portAt + 1]) : 4390;

if (!folder) {
  console.error('Usage: node serve.mjs <mod-folder> [--check] [--port 4390]');
  process.exit(2);
}
const root = resolve(folder);

const TYPES = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  map: 'application/json; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  wasm: 'application/wasm',
};

// ─────────────────────────── the check ───────────────────────────

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(relative(root, path).split(sep).join('/'));
  }
  return out;
}

const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}$/;

/** Everything that would stop this folder publishing or loading, as sentences. Empty is ready. */
async function check() {
  const problems = [];
  const files = await walk(root);

  if (!files.includes('index.html')) problems.push('There is no index.html at the top of the folder — a mod opens there.');
  if (!files.includes('manifest.json')) problems.push('There is no manifest.json.');
  if (files.length > policy.limits.files) problems.push(`That is ${files.length} files; a mod holds at most ${policy.limits.files}.`);

  let bytes = 0;
  for (const path of files) {
    const segments = path.split('/');
    if (segments.length > 8 || !segments.every((segment) => SEGMENT.test(segment))) {
      problems.push(`${path}: a path is letters, digits, dots, hyphens and underscores, nothing starting with a dot. Delete it or rename it.`);
      continue;
    }
    const ext = extname(path).slice(1).toLowerCase();
    if (!policy.types.includes(ext)) {
      problems.push(`${path}: vibFolio does not serve .${ext || '(no extension)'} files. Delete it or move it out of the mod's folder.`);
      continue;
    }
    bytes += (await stat(join(root, path))).size;

    if (ext === 'html' || ext === 'htm') {
      const html = await readFile(join(root, path), 'utf8');
      for (const tag of html.match(/<script\b[^>]*>/gi) ?? []) {
        if (!/\bsrc\s*=/.test(tag)) problems.push(`${path}: an inline <script> never runs in a mod. Move the code into a .js file and load it with src.`);
      }
      if (/\son[a-z]+\s*=/i.test(html)) problems.push(`${path}: an onclick= style attribute never runs in a mod. Use addEventListener in a .js file.`);
      for (const url of html.match(/(?:src|href)\s*=\s*["']?(?:https?:)?\/\/[^"'\s>]+/gi) ?? []) {
        problems.push(`${path}: ${url.replace(/^(?:src|href)\s*=\s*["']?/i, '')} is on another site. A mod loads only its own files — copy it into the folder.`);
      }
      for (const url of html.match(/(?:src|href)\s*=\s*["']\/(?!\/)[^"']*/gi) ?? []) {
        problems.push(`${path}: ${url.replace(/^(?:src|href)\s*=\s*["']/i, '')} starts with a slash. Use a relative address, like app.js.`);
      }
    }
    if (ext === 'css') {
      const css = await readFile(join(root, path), 'utf8');
      for (const url of css.match(/(?:@import\s+|url\()\s*["']?(?:https?:)?\/\/[^"')\s]+/gi) ?? []) {
        problems.push(`${path}: ${url.replace(/^(?:@import\s+|url\()\s*["']?/i, '')} is on another site. Fonts and images have to be files in the mod.`);
      }
    }
    if (ext === 'js' || ext === 'mjs') {
      const js = await readFile(join(root, path), 'utf8');
      if (/\beval\s*\(|new\s+Function\s*\(/.test(js)) problems.push(`${path}: eval and new Function never run in a mod.`);
      if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(js) && !path.endsWith('vibfolio-mod-sdk.js')) {
        problems.push(`${path}: alert, confirm and prompt do nothing in a mod. Draw it in the page, or use vibfolio.toast.`);
      }
      if (/\bwindow\.open\s*\(|\blocalStorage\b|\bsessionStorage\b|document\.cookie/.test(js)) {
        problems.push(`${path}: a mod cannot open windows or rely on the browser's own storage. Keep what it remembers with vibfolio.storage.`);
      }
    }
  }
  if (bytes > policy.limits.bundle) problems.push(`The folder weighs ${(bytes / 1_048_576).toFixed(1)} MB; a mod weighs at most ${policy.limits.bundle / 1_048_576} MB.`);

  let manifest = null;
  if (files.includes('manifest.json')) {
    try {
      manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
    } catch {
      problems.push('manifest.json is not valid JSON.');
    }
  }
  if (manifest) {
    const keys = ['name', 'version', 'description', 'permissions', 'surfaces', 'network'];
    for (const key of Object.keys(manifest)) if (!keys.includes(key)) problems.push(`manifest.json: vibFolio does not know the key "${key}".`);
    if (!/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(String(manifest.version))) {
      problems.push('manifest.json: a version is three numbers, like 1.0.0.');
    }
    for (const permission of manifest.permissions ?? []) {
      if (!policy.permissions.includes(permission)) problems.push(`manifest.json: "${permission}" is not a permission vibFolio has.`);
    }
    const asked = new Set(manifest.permissions ?? []);
    for (const path of files.filter((file) => /\.m?js$/.test(file) && !file.endsWith('vibfolio-mod-sdk.js'))) {
      const js = await readFile(join(root, path), 'utf8');
      for (const [method, spec] of Object.entries(policy.methods)) {
        const helper = HELPERS[method];
        if (!helper || !helper.test(js)) continue;
        const need = spec.permission;
        if (need === null) continue;
        const ok = need === 'storage' ? asked.has('storage.private') || asked.has('storage.shared') : asked.has(need);
        if (!ok) {
          problems.push(`${path} calls ${method}, but manifest.json does not ask for ${need === 'storage' ? 'storage.private or storage.shared' : need}.`);
        }
      }
    }
  }
  return { problems, files, manifest };
}

/** How each method shows up in a mod's own code, to compare with what its manifest asks for. */
const HELPERS = {
  'me.read': /\.me\(\)|['"]me\.read['"]/,
  'feed.read': /\.feed\(|['"]feed\.read['"]/,
  'entries.read': /\.entries\(|['"]entries\.read['"]/,
  'projects.read': /\.projects\(|['"]projects\.read['"]/,
  'aide.activity.read': /\.aideActivity\(|['"]aide\.activity\.read['"]/,
  'storage.get': /\.storage\.(?:get|set|delete|list)\(|['"]storage\.(?:get|set|delete|list)['"]/,
  'entry.prepare': /\.prepareEntry\(|['"]entry\.prepare['"]/,
  'message.prepare': /\.prepareMessage\(|['"]message\.prepare['"]/,
};

const { problems, manifest } = await check();
if (problems.length) {
  console.log(`${problems.length === 1 ? 'One thing needs' : `${problems.length} things need`} fixing before this mod will work:`);
  for (const problem of problems) console.log(`  - ${problem}`);
} else {
  console.log(`${manifest?.name ?? 'The mod'} ${manifest?.version ?? ''} is ready to publish.`.replace(/\s+\./, '.'));
}
if (checkOnly) process.exit(problems.length ? 1 : 0);

// ─────────────────────────── the two servers ───────────────────────────

const shellOrigin = `http://localhost:${port}`;
const modOrigin = `http://localhost:${port + 1}`;

function modPolicy(network) {
  const connect = ["'self'", ...(Array.isArray(network) ? network : [])].join(' ');
  return [...policy.csp, `connect-src ${connect}`, `frame-ancestors ${shellOrigin}`].join('; ');
}

async function sendFile(res, file, headers) {
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store', ...headers });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not in this mod.');
  }
}

/** A path inside the folder, or null for one that climbs out of it. */
function inside(base, urlPath) {
  const path = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const full = resolve(base, path);
  return full === base || full.startsWith(base + sep) ? full : null;
}

createServer(async (req, res) => {
  const full = inside(root, req.url ?? '/');
  if (!full) return sendFile(res, '', {});
  // Read the manifest on every request, so an edit is live on the next reload.
  let network = [];
  try {
    network = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8')).network ?? [];
  } catch {}
  return sendFile(res, full, {
    'Content-Security-Policy': modPolicy(network),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
}).listen(port + 1, 'localhost');

createServer(async (req, res) => {
  const url = req.url ?? '/';
  if (url === '/' || url.startsWith('/?')) return sendFile(res, join(here, 'harness.html'), {});
  if (url === '/harness.js' || url === '/harness.css' || url === '/policy.json') return sendFile(res, join(here, url.slice(1)), {});
  if (url === '/manifest.json') return sendFile(res, join(root, 'manifest.json'), {});
  if (url === '/mod-origin') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ origin: modOrigin, problems: (await check()).problems }));
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not here.');
}).listen(port, 'localhost', () => {
  console.log(`Open ${shellOrigin} to try it. The mod reloads with the page; stop with Ctrl-C.`);
});
