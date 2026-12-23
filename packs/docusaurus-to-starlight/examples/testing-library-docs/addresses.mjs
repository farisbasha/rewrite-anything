#!/usr/bin/env node
// Writes the address list of the content proof (proof/PREREG.md, "Content proof") from the original's build: every HTML page
// (its address without index.html and without a trailing slash; `/` for the home page), the sitemap, the blog feeds,
// opensearch.xml and every file of static/ (img/...), plus two unknown addresses (the 404 page). Docusaurus's own bundles
// (assets/) are not addresses of the site: they are how Docusaurus works, and the port has none of them.
// Usage: node addresses.mjs <original-build-dir> [urls.json]   No dependency. MIT.
import fs from 'node:fs';
import path from 'node:path';

const build = path.resolve(process.argv[2] ?? 'build');
const out = process.argv[3] ?? path.join(import.meta.dirname, 'urls.json');
const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else files.push(path.relative(build, f).split(path.sep).join('/'));
  }
};
walk(build);
const paths = new Set(['/docs/no-such-page', '/no-such-page']);
for (const f of files) {
  if (f.startsWith('assets/') || f === '404.html') continue;
  if (f.endsWith('.html')) paths.add(`/${f.replace(/(^|\/)index\.html$/, '')}`.replace(/(.)\/$/, '$1'));
  else paths.add(`/${f}`);
}
const list = [...paths].sort().map((p) => ({ path: p }));
fs.writeFileSync(out, `${JSON.stringify(list, null, 1)}\n`);
console.log(`${out}: ${list.length} addresses`);
