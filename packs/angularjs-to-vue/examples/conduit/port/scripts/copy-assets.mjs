// Copies the stylesheet the original links (index.html: `main.css`, served next to index.html) into public/,
// so that vite copies it unchanged to dist/main.css (rule check.10). The copy is checked byte for byte (sha256).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.resolve(root, '..', 'assets', 'main.css');
const to = path.resolve(root, 'public', 'main.css');
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.copyFileSync(from, to);
const want = sha256(from);
const got = sha256(to);
if (want !== got) {
  console.error(`main.css copy differs: ${want} != ${got}`);
  process.exit(1);
}
console.log(`copied ${path.relative(root, from)} -> ${path.relative(root, to)} (sha256 ${got})`);
