// Copies the stylesheet the original links (index.html: `main.css`, served next to index.html) into public/,
// so that vite copies it unchanged to dist/main.css.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.resolve(root, '..', 'assets', 'main.css');
const to = path.resolve(root, 'public', 'main.css');
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.copyFileSync(from, to);
console.log(`copied ${path.relative(root, from)} -> ${path.relative(root, to)}`);
