// Copies the Inter web fonts of inter-ui 3.15.0 into public/fonts, the addresses ember-styleguide's CSS loads them from
// (/fonts/Inter-*.woff2?v=3.15). The files are byte-identical to the ones ember-styleguide 11.3.1 ships (checked with shasum).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const src = path.join(path.dirname(require.resolve('inter-ui/package.json')), 'Inter (web)');
const out = path.join(import.meta.dirname, '..', 'public', 'fonts');
fs.mkdirSync(out, { recursive: true });
for (const f of ['Inter-Regular', 'Inter-SemiBold', 'Inter-ExtraLight', 'Inter-Italic', 'Inter-SemiBoldItalic'])
  for (const ext of ['woff2', 'woff']) fs.copyFileSync(path.join(src, `${f}.${ext}`), path.join(out, `${f}.${ext}`));
fs.copyFileSync(path.join(src, 'Inter-roman.var.woff2'), path.join(out, 'Inter-roman.var.woff2'));
