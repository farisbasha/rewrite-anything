import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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

function capture(fn: () => number): { code: number; out: string; err: string } {
  const log = console.log;
  const write = process.stdout.write.bind(process.stdout);
  const errFn = console.error;
  let out = '';
  let err = '';
  console.log = (...a: unknown[]) => {
    out += `${a.join(' ')}\n`;
  };
  process.stdout.write = ((s: string) => {
    out += s;
    return true;
  }) as typeof process.stdout.write;
  console.error = (...a: unknown[]) => {
    err += `${a.join(' ')}\n`;
  };
  try {
    return { code: fn(), out, err };
  } finally {
    console.log = log;
    process.stdout.write = write;
    console.error = errFn;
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
      capture(() => packList({ mode: 'app', status: 'experimental' }, root)).err,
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
      lines.some((l) => /^expo-to-swiftui\s+app\s+\S+\s+react-native-expo -> swiftui$/.test(l)),
      out,
    );
    const idsOf = lines.map((l) => l.split(/\s/)[0]);
    assert.deepEqual(idsOf, [...idsOf].sort());
  });

  it('empty --from or --to is a usage error, not "no filter"', () => {
    const entries = buildCatalog(makeRoot('empty', false), {});
    assert.throws(() => listRows(entries, { from: '' }), /--from needs a value/);
    assert.throws(() => listRows(entries, { to: '  ' }), /--to needs a value/);
  });

  it('filters combine with AND and keep matching rows', () => {
    const entries = buildCatalog(makeRoot('and'), {});
    assert.deepEqual(
      listRows(entries, { status: 'verified', mode: 'app', from: 'alpha', to: 'beta' }).map((r) => r.id),
      ['alpha-to-beta'],
    );
    assert.deepEqual(listRows(entries, { status: 'verified', mode: 'api' }), []);
  });

  it('a pack.yaml that claims verified without a ledger entry is listed experimental', () => {
    const root = path.join(tmp, 'claims');
    fs.mkdirSync(path.join(root, 'packs'), { recursive: true });
    fs.mkdirSync(path.join(root, 'proofs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'package.json'), '{}');
    const dir = makePack(tmp, (m) => {
      m.status = 'verified';
    });
    fs.cpSync(dir, path.join(root, 'packs', 'alpha-to-beta'), { recursive: true });
    const { out } = capture(() => packList({ json: true }, root));
    assert.equal(JSON.parse(out).packs[0].status, 'experimental');
  });

  it('notes a missing ledger on stderr and keeps stdout the list', () => {
    const root = makeRoot('noted', false);
    fs.rmSync(path.join(root, 'proofs'), { recursive: true });
    const { out, err } = capture(() => packList({}, root));
    assert.match(err, /no proof ledger copy/);
    assert.ok(out.startsWith('alpha-to-beta'));
  });

  it('--json with no match is an empty packs array; rows are sorted by id', () => {
    const root = makeRoot('emptyjson');
    const none = JSON.parse(capture(() => packList({ json: true, from: 'nothing' }, root)).out);
    assert.deepEqual(none.packs, []);
    const all = JSON.parse(capture(() => packList({ json: true }, root)).out);
    assert.deepEqual(
      all.packs.map((p: { id: string }) => p.id),
      ['alpha-to-beta', 'gamma-to-delta'],
    );
  });

  it('through the CLI: a bad filter exits 1 with the usage error, a good one exits 0', () => {
    const cli = path.join(repo, 'dist/src/cli.js');
    const bad = spawnSync(process.execPath, [cli, 'pack', 'list', '--mode', 'web'], {
      cwd: repo,
      encoding: 'utf8',
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /--mode must be one of app, api, lib/);
    const empty = spawnSync(process.execPath, [cli, 'pack', 'list', '--from', ''], {
      cwd: repo,
      encoding: 'utf8',
    });
    assert.equal(empty.status, 1);
    const ok = spawnSync(process.execPath, [cli, 'pack', 'list', '--json', '--to', 'swiftui'], {
      cwd: repo,
      encoding: 'utf8',
    });
    assert.equal(ok.status, 0, ok.stderr);
    assert.ok(JSON.parse(ok.stdout).packs.length > 0);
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
