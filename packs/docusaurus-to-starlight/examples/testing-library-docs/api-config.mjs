#!/usr/bin/env node
// From packs/gatsby-to-astro/examples/lumen/api-config.mjs; the title, the names and ports of the sides and the files differ.
// Writes the `rwa prove api` config of the content proof from the address list: one GET per address of urls.json
// (addresses.mjs), compared on status, Content-Type and the body (HTML reduced to its facts by page-facts.mjs, XML whole but for
// a sitemap's order and the feeds' post HTML, files by hash).
// Usage: node api-config.mjs [urls.json] [testing-library-docs.api.json]   The output is committed.
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const urls = JSON.parse(fs.readFileSync(process.argv[2] ?? path.join(here, 'urls.json'), 'utf8'));
const out = process.argv[3] ?? path.join(here, 'testing-library-docs.api.json');
const side = (name, which, port) => ({ name, baseUrl: `\${RWA_${which}_URL:-http://127.0.0.1:${port}}`, reset: 'true', ready: { path: '/', timeoutMs: 120000 } });
const cfg = {
  title: 'Testing Library docs: Docusaurus 2 to Astro Starlight, every address',
  outDir: 'out',
  headers: { Accept: '*/*' },
  old: side('docusaurus', 'OLD', 18131),
  new: side('starlight', 'NEW', 18132),
  corpus: [{ kind: 'requests', requests: urls.map((u, i) => ({ id: `a${String(i + 1).padStart(3, '0')}`, method: 'GET', path: u.path })) }],
  probes: { enabled: false },
  matrix: { enabled: false },
  normalise: {
    headers: ['content-type', 'location'],
    body: { ids: false, timestamps: false, tokens: false, uuids: false, captured: false },
    commands: [{ id: 'page-facts', command: 'node ./page-facts.mjs' }],
  },
  noiseRuns: 1,
  timeoutMs: 30000,
};
fs.writeFileSync(out, `${JSON.stringify(cfg, null, 2)}\n`);
console.log(`${out}: ${urls.length} requests`);
