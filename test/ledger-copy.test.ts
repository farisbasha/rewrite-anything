import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';

import { LEDGER_STALE_DAYS, ledgerCopyInfo } from '../src/core/ledger/ledger.js';
import { makePack, repo, tmpRoot } from './helpers/pack.js';

const tmp = tmpRoot();
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const cli = path.join(repo, 'dist/src/cli.js');
const DAY = 86_400_000;
let n = 0;

/** A checkout with one pack under packs/ and, unless `ledger` is false, a ./proofs copy pulled `ageDays` ago. */
function checkout(o: { ageDays?: number; ledger?: boolean; packAfterPull?: boolean } = {}) {
  const root = path.join(tmp, `root${n++}`);
  fs.mkdirSync(path.join(root, 'packs'), { recursive: true });
  fs.renameSync(makePack(root), path.join(root, 'packs', 'alpha-to-beta'));
  const pulled = Date.now() - (o.ageDays ?? 0) * DAY;
  const yaml = path.join(root, 'packs', 'alpha-to-beta', 'pack.yaml');
  // the pack predates the pull unless the test says otherwise
  const packTime = o.packAfterPull ? pulled + 60_000 : pulled - 60_000;
  fs.utimesSync(yaml, packTime / 1000, packTime / 1000);
  if (o.ledger !== false) {
    const marker = path.join(root, 'proofs', '.commit');
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    fs.writeFileSync(marker, `${'a'.repeat(40)}\n`);
    fs.utimesSync(marker, pulled / 1000, pulled / 1000);
  }
  return root;
}

describe('ledger copy: is the local copy behind?', () => {
  const env = process.env.RWA_LEDGER;
  delete process.env.RWA_LEDGER;
  after(() => {
    if (env !== undefined) process.env.RWA_LEDGER = env;
  });

  it('a fresh ./proofs copy is not stale and says nothing', () => {
    const info = ledgerCopyInfo(checkout({ ageDays: 0.1 }));
    assert.equal(info.source, 'local');
    assert.equal(info.stale, false);
    assert.equal(info.notice, null);
    assert.equal(info.commit, 'a'.repeat(40));
    assert.ok(info.pulledAt && !Number.isNaN(Date.parse(info.pulledAt)));
  });

  it(`a copy older than ${LEDGER_STALE_DAYS} day is stale and names its age and the fix`, () => {
    const info = ledgerCopyInfo(checkout({ ageDays: 3.2 }));
    assert.equal(info.stale, true);
    assert.equal(info.ageDays, 3.2);
    assert.match(
      info.notice ?? '',
      /^ledger copy is 3 days old \(pulled \d{4}-\d{2}-\d{2}\): run `rwa ledger pull`$/,
    );
  });

  it('a copy older than a pack in the checkout is stale even when it is recent', () => {
    const info = ledgerCopyInfo(checkout({ ageDays: 0.1, packAfterPull: true }));
    assert.equal(info.stale, true);
    assert.equal(info.newerPack, 'alpha-to-beta');
    assert.match(info.notice ?? '', /ledger copy is older than packs\/alpha-to-beta .*run `rwa ledger pull`/);
  });

  it('no copy at all: every pack is experimental, and the notice says how to get one', () => {
    const info = ledgerCopyInfo(checkout({ ledger: false }));
    assert.equal(info.source, 'none');
    assert.equal(info.pulledAt, null);
    assert.match(info.notice ?? '', /no proof ledger copy.*rwa ledger pull/);
  });

  it('a --ledger folder that `rwa ledger pull` did not make is the caller’s and is never called stale', () => {
    const root = checkout({ ledger: false });
    const dir = path.join(root, 'checkout-of-proofs');
    fs.mkdirSync(dir);
    const old = (Date.now() - 30 * DAY) / 1000;
    fs.utimesSync(dir, old, old);
    const info = ledgerCopyInfo(root, dir);
    assert.equal(info.source, 'flag');
    assert.equal(info.stale, false);
    assert.equal(info.notice, null);
  });
});

describe('ledger copy: commands say so', () => {
  const run = (cwd: string, ...args: string[]) => {
    const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };
    delete env.RWA_LEDGER;
    return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', env });
  };

  it('`rwa pack catalog --json` adds a ledger field and prints the notice on stderr', () => {
    const r = run(checkout({ ageDays: 5 }), 'pack', 'catalog', '--json');
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.ledger.source, 'local');
    assert.equal(out.ledger.stale, true);
    assert.equal(out.ledger.ageDays, 5);
    assert.match(out.ledger.notice, /ledger copy is 5 days old/);
    assert.equal(out.packs.length, 1);
    assert.match(r.stderr, /note: ledger copy is 5 days old \(pulled .*\): run `rwa ledger pull`/);
  });

  it('`rwa pack catalog` with a fresh copy prints no notice', () => {
    const r = run(checkout({ ageDays: 0.1 }), 'pack', 'catalog');
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stderr, /ledger copy/);
  });
});
