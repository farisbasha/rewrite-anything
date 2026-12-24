import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';

import { buildCatalog } from '../src/core/packs/catalog.js';
import { listRows, packList, renderRows } from '../src/core/packs/list.js';
import { scaffoldPack } from '../src/core/packs/scaffold.js';
import { writeEntry } from './helpers/ledger.js';
import { makePack, repo, tmpRoot } from './helpers/pack.js';

const tmp = tmpRoot();
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function makeRoot(name: string, withLedger = true): string {
  const root = path.join(tmp, name);
  fs.mkdirSync(path.join(root, 'packs'), { recursive: true });
  fs.mkdirSync(path.join(root, 'proofs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'package.json'), '{}');
  fs.cpSync(makePack(tmp), path.join(root, 'packs', 'alpha-to-beta'), { recursive: true });
  if (withLedger) writeEntry(path.join(root, 'proofs'), { runId: '123456' });
  scaffoldPack({ name: 'gamma-to-delta', root, mode: 'api' });
  return root;
}

function capture(fn: () => number): { code: number; out: string } {
  const log = console.log;
  const write = process.stdout.write.bind(process.stdout);
  const err = console.error;
  let out = '';
  console.log = (...a: unknown[]) => {
    out += `${a.join(' ')}\n`;
  };
  process.stdout.write = ((s: string) => {
    out += s;
    return true;
  }) as typeof process.stdout.write;
  console.error = () => {};
  try {
    return { code: fn(), out };
  } finally {
    console.log = log;
    process.stdout.write = write;
    console.error = err;
  }
}

describe('pack list', () => {
  it('lists every pack sorted by id with the catalog status, aligned', () => {
    const root = makeRoot('all');
    const { code, out } = capture(() => packList({}, root));
    assert.equal(code, 0);
    assert.equal(
      out,
      'alpha-to-beta   app  verified      alpha -> beta\ngamma-to-delta  api  experimental  gamma -> delta\n',
    );
  });

  it('filters by status, mode, from and to (case-insensitive); unknown values fail', () => {
    const root = makeRoot('filters');
    const entries = buildCatalog(root, {});
    const ids = (f: Parameters<typeof listRows>[1]) => listRows(entries, f).map((r) => r.id);
    assert.deepEqual(ids({ status: 'verified' }), ['alpha-to-beta']);
    assert.deepEqual(ids({ mode: 'api' }), ['gamma-to-delta']);
    assert.deepEqual(ids({ from: 'Alpha' }), ['alpha-to-beta']);
    assert.deepEqual(ids({ to: 'delta' }), ['gamma-to-delta']);
    assert.deepEqual(ids({ status: 'experimental', mode: 'app' }), []);
    assert.throws(() => ids({ status: 'great' }), /--status must be one of/);
    assert.throws(() => ids({ mode: 'web' }), /--mode must be one of/);
    assert.match(
      capture(() => packList({ mode: 'app', status: 'experimental' }, root)).out,
      /no packs match/,
    );
  });

  it('--json prints the rows and the ledger copy', () => {
    const root = makeRoot('json');
    const { out } = capture(() => packList({ json: true, status: 'verified' }, root));
    const j = JSON.parse(out);
    assert.equal(j.schema, 'rewrite-anything/pack-list@0');
    assert.deepEqual(j.packs, [
      { id: 'alpha-to-beta', mode: 'app', status: 'verified', from: 'alpha', to: 'beta' },
    ]);
    assert.ok('ledger' in j);
  });

  it('without a ledger every pack is experimental (the same as the catalog)', () => {
    const root = makeRoot('noledger', false);
    const rows = listRows(buildCatalog(root, {}));
    assert.ok(rows.every((r) => r.status === 'experimental'));
  });

  it('lists the packs of the repository', () => {
    const { code, out } = capture(() => packList({}, repo));
    assert.equal(code, 0);
    const lines = out.trim().split('\n');
    assert.ok(lines.length > 5);
    assert.ok(
      lines.some((l) => /^expo-to-swiftui\s+app\s+\S+\s+expo -> swiftui$/.test(l)),
      out,
    );
    const sorted = [...lines].sort((a, b) => a.split(/\s/)[0].localeCompare(b.split(/\s/)[0]));
    assert.deepEqual(
      lines.map((l) => l.split(/\s/)[0]),
      sorted.map((l) => l.split(/\s/)[0]),
    );
  });

  it('renderRows pads columns', () => {
    assert.equal(
      renderRows([
        { id: 'a', mode: 'app', status: 'stable', from: 'x', to: 'y' },
        { id: 'bbb', mode: 'api', status: 'verified', from: 'x', to: 'y' },
      ]),
      'a    app  stable    x -> y\nbbb  api  verified  x -> y\n',
    );
  });
});
