import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';

/** The porter's self-check list (fidelity.09): the twelfth sample's patterns, written small. */
const dir = mkdtempSync(join(tmpdir(), 'rwa-triggers-'));
after(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(join(dir, 'src'));
mkdirSync(join(dir, 'node_modules'));
writeFileSync(
  join(dir, 'src', 'Layout.jsx'),
  [
    'export function Bar({ n }) {',
    '  return (',
    '    <button className="icon-btn" aria-label="Notifications">',
    '      <Bell size={18} />',
    '      {n > 0 && <span className="dot">{n}</span>}',
    '    </button>',
    '  );',
    '}',
    'export const Perks = ({ p }) => <li><span>✓</span> {p}</li>;',
    'export const uid = () => Math.random().toString(36).slice(2, 8);',
  ].join('\n'),
);
writeFileSync(
  join(dir, 'src', 'app.css'),
  '.hero {\n  background: linear-gradient(120deg, #0ea5e9, #6366f1);\n}\n',
);
writeFileSync(join(dir, 'node_modules', 'x.js'), 'Math.random(); linear-gradient(');

const repo = resolve(import.meta.dirname, '../..');
const { scan } = await import(
  pathToFileURL(join(repo, 'packs/react-web-to-expo/snippets/rule-triggers.mjs')).href
);

describe('rule-triggers: the rules an original touches', () => {
  const found = scan(dir) as Map<string, { by: Record<string, string[]>; count: number }>;
  const places = (id: string) => Object.values(found.get(id)?.by ?? {}).flat();

  it('finds a count inside a control, a gradient, a glyph before a label and a random id, with file and line', () => {
    assert.deepEqual(places('a11y.11'), ['src/Layout.jsx:3']);
    assert.deepEqual(places('layout.18'), ['src/app.css:2']);
    assert.ok(places('text.14').includes('src/Layout.jsx:9'));
    assert.deepEqual(places('determinism.10'), ['src/Layout.jsx:10']);
  });

  it('skips node_modules and lists nothing the source does not touch', () => {
    assert.equal(found.get('layout.18')?.count, 1);
    assert.equal(found.has('form.05'), false);
    assert.equal(found.has('tw.01'), false);
  });
});
