import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';

import { freshness } from '../src/core/ledger/freshness.js';
import { loadLedger } from '../src/core/ledger/ledger.js';
import { buildCatalog, renderCatalog } from '../src/core/packs/catalog.js';
import { checkPack } from '../src/core/packs/check.js';
import { scaffoldPack } from '../src/core/packs/scaffold.js';
import { writeEntry } from './helpers/ledger.js';
import { goldReport, makePack, repo, tmpRoot } from './helpers/pack.js';

const issues = (await import(pathToFileURL(path.join(repo, 'scripts/proof-issues.mjs')).href)) as {
  ARCHIVED_DAYS: number;
  UNMAINTAINED_DAYS: number;
  // biome-ignore lint/suspicious/noExplicitAny: the script is plain JavaScript
  decide: (entries: any[], open: Map<string, number>) => any[];
  // biome-ignore lint/suspicious/noExplicitAny: the script is plain JavaScript
  findingKinds: (report: any) => Set<string>;
  baselineOf: (
    ledger: string,
    meta: Record<string, unknown>,
    self: string,
  ) => { result: string; kinds: string[]; entry: string } | null;
  maintainersOf: (text: string) => string[];
  sweep: (
    // biome-ignore lint/suspicious/noExplicitAny: the script is plain JavaScript
    issues: any[],
    existing: Set<string>,
    now: Date,
  ) => { write: { marker: string }[]; remove: string[] };
};
const { ARCHIVED_DAYS, baselineOf, decide, findingKinds, maintainersOf, sweep, UNMAINTAINED_DAYS } = issues;

const tmp = tmpRoot();
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
let n = 0;
const dir = () => {
  const d = path.join(tmp, `l${n++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const now = new Date('2026-12-20T00:00:00Z');
const D = (iso: string) => `${iso}T00:00:00.000Z`;
const rep = (items: Record<string, 'pass' | 'fail'>) => {
  const r = JSON.parse(fs.readFileSync(goldReport, 'utf8'));
  r.results = Object.entries(items).map(([id, status]) => ({ id, status }));
  return JSON.stringify(r);
};

describe('freshness flags', () => {
  it('a proof older than 120 days is stale; a younger one is not', () => {
    const d = dir();
    writeEntry(d, { recorded: D('2026-07-01') });
    assert.deepEqual(freshness(loadLedger(d), 'alpha-to-beta', now).flags, ['stale']);
    const d2 = dir();
    writeEntry(d2, { recorded: D('2026-12-01') });
    assert.deepEqual(freshness(loadLedger(d2), 'alpha-to-beta', now).flags, []);
  });

  it('a second application never changes the matrix, the pass rate or the flags of the first', () => {
    const d = dir();
    writeEntry(d, { recorded: D('2026-12-01'), stack: [{ id: 'react-native', version: '0.88' }] });
    const before = freshness(loadLedger(d), 'alpha-to-beta', now);
    writeEntry(d, {
      app: 'driftnote',
      recorded: D('2026-12-12'),
      stack: [{ id: 'react-native', version: '0.81.5' }],
    });
    const after = freshness(loadLedger(d), 'alpha-to-beta', now);
    assert.deepEqual(after, before);
    assert.equal(after.matrix[0].proven, '0.88');
  });

  it('a failing fresh run flags stale, and a passing one clears it', () => {
    const stack = (v: string) => [{ id: 'fastify', version: v }];
    const d = dir();
    writeEntry(d, { recorded: D('2026-12-01'), stack: stack('5.2') });
    writeEntry(d, { recorded: D('2026-12-10'), kind: 'fresh', result: 'fail', stack: stack('6.0') });
    const f = freshness(loadLedger(d), 'alpha-to-beta', now);
    assert.deepEqual(f.flags, ['stale']);
    assert.match(f.notes.join(), /fastify 5\.2 to 6\.0 \(new major\)/);
    assert.deepEqual(f.matrix, [
      {
        id: 'fastify',
        proven: '5.2',
        provenOn: '2026-12-01',
        current: '6.0',
        currentOn: '2026-12-10',
        currentResult: 'fail',
      },
    ]);
    writeEntry(d, { recorded: D('2026-12-15'), kind: 'fresh', stack: stack('6.0') });
    assert.deepEqual(freshness(loadLedger(d), 'alpha-to-beta', now).flags, []);
  });

  it('a failing scheduled proof demotes the pack (status and flag); a green rerun restores it', () => {
    const d = dir();
    writeEntry(d, { recorded: D('2026-12-01') });
    writeEntry(d, { recorded: D('2026-12-08'), kind: 'repro', result: 'fail' });
    const ledger = loadLedger(d);
    const r = checkPack(makePack(tmp), { now, ledger });
    assert.equal(r.effective, 'experimental');
    assert.ok(r.flags.includes('demoted'));
    writeEntry(d, { recorded: D('2026-12-15'), kind: 'repro' });
    const ok = checkPack(makePack(tmp), { now, ledger: loadLedger(d) });
    assert.equal(ok.effective, 'verified');
    assert.ok(!ok.flags.includes('demoted'));
  });

  it('unmaintained and archived markers become flags; an archived pack is not shipped', () => {
    const d = dir();
    writeEntry(d, { recorded: D('2026-12-01') });
    fs.writeFileSync(
      path.join(d, 'alpha-to-beta', 'unmaintained.json'),
      JSON.stringify({ since: D('2026-12-10'), issue: 7 }),
    );
    assert.deepEqual(freshness(loadLedger(d), 'alpha-to-beta', now).flags, ['unmaintained']);
    fs.writeFileSync(
      path.join(d, 'alpha-to-beta', 'archived.json'),
      JSON.stringify({ since: D('2026-12-12') }),
    );
    assert.deepEqual(freshness(loadLedger(d), 'alpha-to-beta', now).flags, ['unmaintained', 'archived']);
  });

  it('per-item pass rate over the last ten runs finds the flaky item', () => {
    const d = dir();
    for (let i = 1; i <= 4; i++)
      writeEntry(d, {
        recorded: D(`2026-12-0${i}`),
        kind: 'repro',
        report: rep({ a: 'pass', b: i === 3 ? 'fail' : 'pass', c: 'fail' }),
        result: 'pass',
      });
    const f = freshness(loadLedger(d), 'alpha-to-beta', now);
    assert.deepEqual(f.flaky, [{ id: 'b', passed: 3, runs: 4 }]);
    assert.deepEqual(f.changed, []);
    assert.deepEqual(f.items, { passed: 2, total: 3, runs: 4 });
  });

  it('an item that changed only when the port (or the judge) changed is not flaky', () => {
    const d = dir();
    for (let i = 1; i <= 4; i++)
      writeEntry(d, {
        recorded: D(`2026-12-0${i}`),
        kind: 'repro',
        portTree: i <= 2 ? 'old-tree' : 'new-tree',
        report: rep({ a: 'pass', b: i <= 2 ? 'pass' : 'fail', c: i === 4 ? 'fail' : 'pass' }),
        result: 'pass',
      });
    const f = freshness(loadLedger(d), 'alpha-to-beta', now);
    assert.deepEqual(f.changed, [{ id: 'b', passed: 2, runs: 4 }]);
    assert.deepEqual(f.flaky, [{ id: 'c', passed: 3, runs: 4 }]);
  });
});

describe('catalog matrix', () => {
  it('lists stack versions with proof dates, waivers, pass rate and flags', () => {
    const root = path.join(tmp, 'cat');
    fs.mkdirSync(path.join(root, 'packs'), { recursive: true });
    fs.mkdirSync(path.join(root, 'proofs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'package.json'), '{}');
    fs.cpSync(makePack(tmp), path.join(root, 'packs', 'alpha-to-beta'), { recursive: true });
    scaffoldPack({ name: 'gamma-to-delta', root });
    writeEntry(path.join(root, 'proofs'), {
      recorded: D('2026-12-01'),
      waivers: 2,
      stack: [{ id: 'fastify', version: '5.2.1' }],
    });
    writeEntry(path.join(root, 'proofs'), {
      recorded: D('2026-12-10'),
      kind: 'fresh',
      result: 'fail',
      stack: [{ id: 'fastify', version: '6.0.0' }],
    });
    const md = renderCatalog(buildCatalog(root, { now }));
    assert.match(md, /## Version matrix/);
    assert.match(
      md,
      /\| \[alpha-to-beta\]\(packs\/alpha-to-beta\) \| fastify \| 5\.2\.1 \| 2026-12-01 \| 6\.0\.0 \(2026-12-10, does not pass\) \| 2 \| /,
    );
    assert.match(md, /\| verified, stale \|/);
    assert.ok(!md.includes('gamma-to-delta](packs/gamma-to-delta) | fastify'));
  });
});

describe('scheduled failure issues (scripts/proof-issues.mjs)', () => {
  it('a failing scheduled proof opens exactly one issue, even when it fails again', () => {
    const entries = [{ pack: 'alpha-to-beta', kind: 'repro', result: 'fail' }];
    assert.deepEqual(decide(entries, new Map()), [
      { type: 'open', pack: 'alpha-to-beta', kind: 'repro', result: 'fail' },
    ]);
    assert.deepEqual(decide(entries, new Map([['alpha-to-beta', 12]])), []);
  });
  it('a green rerun closes the open issue; a maintainer proof run never opens or closes', () => {
    const open = new Map([['alpha-to-beta', 12]]);
    assert.deepEqual(decide([{ pack: 'alpha-to-beta', kind: 'fresh', result: 'pass' }], open), [
      { type: 'close', pack: 'alpha-to-beta', issue: 12 },
    ]);
    assert.deepEqual(decide([{ pack: 'alpha-to-beta', kind: 'prove', result: 'pass' }], open), []);
    assert.deepEqual(decide([{ pack: 'alpha-to-beta', kind: 'prove', result: 'fail' }], new Map()), []);
  });
  // A report whose one result failed with the given findings ([category, id suffix, severity, waived?]).
  const failing = (fs_: [string, string, string, boolean?][]) => ({
    results: [
      { id: 'a', status: 'pass', metrics: { findings: [] } },
      {
        id: 'b',
        status: 'close',
        metrics: {
          findings: fs_.map(([category, detail, severity, waived], i) => ({
            id: `response:step-${i}:${category}${detail ? `:${detail}` : ''}`,
            category,
            severity,
            summary: 'x',
            ...(waived ? { waiver: 'w' } : {}),
          })),
        },
      },
    ],
  });
  it('finding kinds: category, header name and severity, waived findings left out, screens without findings by id', () => {
    assert.deepEqual(
      [
        ...findingKinds(
          failing([
            ['header', 'vary', 'low'],
            ['header', 'vary', 'low'],
            ['value', '', 'medium'],
            ['cascade', '', 'low', true],
          ]),
        ),
      ],
      ['header:vary@low', 'value@medium'],
    );
    assert.deepEqual(
      [...findingKinds({ results: [{ id: 'dashboard', status: 'fail', metrics: { inkMatch: 92 } }] })],
      ['result:dashboard@fail'],
    );
  });
  it('a scheduled failure with the same finding kinds as the failing newest proof is known: no issue', () => {
    const baseline = {
      result: 'fail',
      kinds: ['header:vary@low', 'header:expires@low'],
      entry: 'alpha-to-beta/p',
    };
    const e = { pack: 'alpha-to-beta', kind: 'repro', result: 'fail', baseline };
    assert.deepEqual(decide([{ ...e, kinds: ['header:vary@low'] }], new Map()), [
      { type: 'known', pack: 'alpha-to-beta', kind: 'repro', baseline: 'alpha-to-beta/p' },
    ]);
    const opens = [{ type: 'open', pack: 'alpha-to-beta', kind: 'repro', result: 'fail' }];
    // a new kind, a higher severity, a passing newest proof, no newest proof, or a run that could not run: an issue
    assert.deepEqual(decide([{ ...e, kinds: ['header:vary@low', 'value@medium'] }], new Map()), opens);
    assert.deepEqual(decide([{ ...e, kinds: ['header:vary@medium'] }], new Map()), opens);
    assert.deepEqual(
      decide([{ ...e, kinds: ['header:vary@low'], baseline: { ...baseline, result: 'pass' } }], new Map()),
      opens,
    );
    assert.deepEqual(decide([{ ...e, kinds: ['header:vary@low'], baseline: null }], new Map()), opens);
    assert.deepEqual(decide([{ ...e, kinds: [] }], new Map()), opens);
    assert.deepEqual(decide([{ ...e, result: 'error', kinds: ['header:vary@low'] }], new Map()), [
      { type: 'open', pack: 'alpha-to-beta', kind: 'repro', result: 'error' },
    ]);
  });
  it('the baseline is the newest maintainer proof of the same application and surface, not a pull request port', () => {
    const d = path.join(tmp, 'baseline');
    const put = (folder: string, meta: object, report: object) => {
      fs.mkdirSync(path.join(d, 'alpha-to-beta', folder), { recursive: true });
      const m = { pack: 'alpha-to-beta', surface: 'api', report: { file: 'report.json' }, ...meta };
      fs.writeFileSync(path.join(d, 'alpha-to-beta', folder, 'meta.json'), JSON.stringify(m));
      fs.writeFileSync(path.join(d, 'alpha-to-beta', folder, 'report.json'), JSON.stringify(report));
    };
    const vary = failing([['header', 'vary', 'low']]);
    put(
      '1-old',
      { kind: 'prove', result: 'pass', recorded: '2026-12-17T00:00:00Z', port: {} },
      { results: [] },
    );
    put('2-prove', { kind: 'prove', result: 'fail', recorded: '2026-12-18T00:00:00Z', port: {} }, vary);
    put(
      '3-pr',
      { kind: 'prove', result: 'pass', recorded: '2026-12-19T00:00:00Z', port: { pr: 7 } },
      { results: [] },
    );
    put(
      '4-cancel',
      { kind: 'prove', result: 'cancelled', recorded: '2026-12-19T01:00:00Z', port: {} },
      { results: [] },
    );
    put(
      '5-web',
      { kind: 'prove', result: 'pass', surface: 'web', recorded: '2026-12-19T02:00:00Z', port: {} },
      { results: [] },
    );
    put(
      '6-app',
      { kind: 'prove', result: 'pass', app: 'two', recorded: '2026-12-19T03:00:00Z', port: {} },
      { results: [] },
    );
    put('7-repro', { kind: 'repro', result: 'fail', recorded: '2026-12-21T00:00:00Z', port: {} }, vary);
    const self = { pack: 'alpha-to-beta', surface: 'api', kind: 'repro' };
    assert.deepEqual(baselineOf(d, self, 'alpha-to-beta/7-repro'), {
      result: 'fail',
      kinds: ['header:vary@low'],
      entry: 'alpha-to-beta/2-prove',
    });
    assert.equal(
      baselineOf(d, { ...self, app: 'two' }, 'alpha-to-beta/7-repro')?.entry,
      'alpha-to-beta/6-app',
    );
    assert.equal(baselineOf(path.join(tmp, 'no-ledger'), self, 'x'), null);
  });
  it('maintainer handles come from the manifest list', () => {
    assert.deepEqual(
      maintainersOf('id: x\nmaintainers:\n  - octocat\n  - hubot\ntargets_schema:\n  a: 1\n'),
      ['octocat', 'hubot'],
    );
  });
  it('the sweep flags 60 quiet days, archives at 180, and clears markers when answered or closed', () => {
    const at = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
    const s = (issues: object[], existing: string[] = []) => sweep(issues, new Set(existing), now);
    assert.equal(UNMAINTAINED_DAYS, 60);
    assert.equal(ARCHIVED_DAYS, 180);
    assert.deepEqual(s([{ pack: 'p', number: 1, created: at(30), state: 'open' }]), {
      write: [],
      remove: [],
    });
    const quiet = s([{ pack: 'p', number: 1, created: at(70), state: 'open' }]);
    assert.deepEqual(
      quiet.write.map((w: { marker: string }) => w.marker),
      ['unmaintained'],
    );
    const old = s([{ pack: 'p', number: 1, created: at(200), state: 'open' }]);
    assert.deepEqual(
      old.write.map((w: { marker: string }) => w.marker),
      ['unmaintained', 'archived'],
    );
    const answered = s(
      [{ pack: 'p', number: 1, created: at(200), maintainerCommentAt: at(5), state: 'open' }],
      ['p/unmaintained', 'p/archived'],
    );
    assert.deepEqual(answered, { write: [], remove: ['p/unmaintained', 'p/archived'].sort() });
    assert.deepEqual(s([], ['p/unmaintained']).remove, ['p/unmaintained']);
  });
});
