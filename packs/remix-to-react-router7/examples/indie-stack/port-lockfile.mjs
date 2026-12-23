// Writes the port's package-lock.json: the original's lockfile (package-lock.original.json) with the changes of
// port-lockfile.delta.json (top-level fields, the entries removed, the entries added or changed: the @remix-run packages leave,
// react-router and @react-router/* come in, every other entry stays as it is). Kept as a delta so that the pack stays under 1 MB;
// the result is checked against the sha256 of the lockfile npm wrote for the port (`npm install --package-lock-only` over the
// original's lockfile, 23 December 2026). Usage: node port-lockfile.mjs <out-file>
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const SHA256 = '163167b6fea26652db0e4e416bd113c44bc06aa3cfb16ab1225b828ffe25e686';
const here = new URL('.', import.meta.url);
const lock = JSON.parse(readFileSync(new URL('package-lock.original.json', here), 'utf8'));
const delta = JSON.parse(readFileSync(new URL('port-lockfile.delta.json', here), 'utf8'));
Object.assign(lock, delta.top);
for (const k of delta.remove) delete lock.packages[k];
Object.assign(lock.packages, delta.set);
// npm writes the entries sorted by key
lock.packages = Object.fromEntries(Object.entries(lock.packages).sort(([a], [b]) => a.localeCompare(b, 'en')));
const text = `${JSON.stringify(lock, null, 2)}\n`;
const got = createHash('sha256').update(text).digest('hex');
if (got !== SHA256) throw new Error(`port lockfile sha256 ${got}, expected ${SHA256}`);
writeFileSync(process.argv[2] ?? 'package-lock.json', text);
