// After `vite build` and the SSR build of src/prerender.ts: writes the first render of sign-in and sign-up into dist/*.html as the
// whole content of <body>, so the browser parses it like the original's markup (dom.19); Vue then hydrates it.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.join(import.meta.dirname, '..');
const { pages } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'prerender.js')).href);
for (const [file, render] of Object.entries(pages)) {
  const p = path.join(root, 'dist', file);
  const html = fs.readFileSync(p, 'utf8');
  // Vite moved the page's script into <head>: what is left in <body> is whitespace, which the render replaces.
  const m = /<body>([\s\S]*)<\/body>/.exec(html);
  if (!m) throw new Error(`${file}: no <body>`);
  if (m[1].trim() !== '') throw new Error(`${file}: <body> holds more than whitespace: ${m[1].trim().slice(0, 80)}`);
  // Nothing after </body></html>: the parser would move that whitespace into the body, after the render.
  const tail = html.slice(m.index + m[0].length);
  if (!/^\s*<\/html>\s*$/.test(tail)) throw new Error(`${file}: something other than </html> after </body>`);
  fs.writeFileSync(p, `${html.slice(0, m.index)}<body>${await render()}</body></html>`);
}
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
