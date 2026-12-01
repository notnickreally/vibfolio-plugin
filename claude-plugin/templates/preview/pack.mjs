#!/usr/bin/env node
// Print a mod folder as the arguments `publish_mod` takes.
//
//   node pack.mjs <mod-folder> <slug> [--anyway]
//
// Writes `{ "slug", "manifest", "files": [{ "path", "content_base64" }] }` to
// stdout — pass it to publish_mod exactly as printed — and a one-line summary
// to stderr. Every file in the folder goes, except anything starting with a
// dot; run `node serve.mjs <mod-folder> --check` first, which says what would
// be refused.
//
// A Claude session sends these arguments by writing every character of them
// in one reply, and a reply that long gets cut off partway — so a bundle past
// SEND_BUDGET is refused here with the size, rather than sent and lost.
// `--anyway` sends it regardless.

import { readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

const SEND_BUDGET = 18_000;

const [folder, slug] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const anyway = process.argv.includes('--anyway');
if (!folder || !slug) {
  console.error('Usage: node pack.mjs <mod-folder> <slug> [--anyway]');
  process.exit(2);
}
const root = resolve(folder);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
const files = [];
let bytes = 0;
for (const path of (await walk(root)).sort()) {
  const content = await readFile(path);
  bytes += content.byteLength;
  files.push({ path: relative(root, path).split(sep).join('/'), content_base64: content.toString('base64') });
}

const base64 = files.reduce((sum, file) => sum + file.content_base64.length, 0);
const size = `${manifest.name} ${manifest.version}: ${files.length} files, ${(bytes / 1024).toFixed(1)} KB (${(base64 / 1024).toFixed(1)} KB as base64).`;
if (base64 > SEND_BUDGET && !anyway) {
  const biggest = [...files].sort((a, b) => b.content_base64.length - a.content_base64.length).slice(0, 3);
  console.error(
    `${size}\nThat is too long to send in one go — keep it under ${(SEND_BUDGET / 1024).toFixed(1)} KB as base64 (about ${Math.floor((SEND_BUDGET * 3) / 4 / 1024)} KB of files). ` +
      `The largest files: ${biggest.map((file) => `${file.path} ${((file.content_base64.length * 3) / 4 / 1024).toFixed(1)} KB`).join(', ')}. ` +
      'Shorten the code and comments, drop what it does not use, and leave vibfolio-mod-sdk.js and tokens.css as they are.',
  );
  process.exit(1);
}
process.stdout.write(`${JSON.stringify({ slug, manifest, files })}\n`);
console.error(size);
