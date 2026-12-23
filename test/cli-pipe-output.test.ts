import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { PNG } from 'pngjs';

/**
 * `process.exit()` right after a big write to a pipe drops the buffered rest: `rwa web compare --json | jq` was cut at 64 KiB.
 * This spawns the built CLI with a pipe, as a shell would, and reads all of its output.
 */
const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'cli.js');

const treeOf = (text: (i: number) => string) => ({
  schema: 'rwa.element-tree.v0',
  source: 'web',
  viewport: { w: 384, h: 200, scale: 1 },
  contentTop: 0,
  contentBottom: 200,
  items: Array.from({ length: 400 }, (_, i) => ({
    id: `n${i}`,
    role: 'text',
    name: '',
    text: text(i),
    rect: { x: 16, y: 16 + (i % 10), w: 60, h: 24 },
    depth: 1,
    interactive: false,
    style: { fg: '#000000', bg: '#ffffff', fontSize: 16 },
  })),
});

test('a large --json report piped to another process arrives whole', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-pipe-'));
  try {
    const png = PNG.sync.write(
      Object.assign(new PNG({ width: 384, height: 200 }), { data: Buffer.alloc(384 * 200 * 4, 255) }),
    );
    const dirs = [
      ['a', (i: number) => `Original text number ${i}`],
      ['b', (i: number) => `Different words for item ${i}`],
    ] as const;
    for (const [name, text] of dirs) {
      const d = path.join(root, name);
      fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'home.tree.json'), JSON.stringify(treeOf(text)));
      fs.writeFileSync(path.join(d, 'home.png'), png);
    }
    const child = spawn(
      process.execPath,
      [cli, 'web', 'compare', path.join(root, 'a'), path.join(root, 'b'), '--json'],
      {
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );
    const chunks: Buffer[] = [];
    // read slowly so the pipe fills and the child has output still buffered when it exits
    child.stdout.pause();
    await new Promise((r) => setTimeout(r, 300));
    child.stdout.on('data', (b: Buffer) => chunks.push(b));
    child.stdout.resume();
    await new Promise((r) => child.on('close', r));
    const out = Buffer.concat(chunks).toString('utf8');
    assert.ok(out.endsWith('}\n'), `output cut after ${out.length} bytes`);
    assert.equal(JSON.parse(out).schema, 'rwa.structural-report.v0');
    assert.ok(out.length > 65536, `fixture too small to cover the 64 KiB pipe limit (${out.length} bytes)`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
