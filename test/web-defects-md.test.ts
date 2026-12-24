import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

// scripts/web-proof/defects-md.py turns the results.tsv of web-mutants.yml into DEFECTS.md. A defect whose page never loaded (every
// mutants.sh prints "error" for a state that was not captured) or whose build failed is an error, never caught and never missed.
const repo = path.resolve(import.meta.dirname, '../..');
const run = (
  rows: string[][],
  control = ['control-unmodified', 'pass', 'pass', 'pass'],
  withScores = false,
) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-wdm-'));
  const tsv = path.join(dir, 'results.tsv');
  fs.writeFileSync(tsv, [control, ...rows].map((r) => r.join('\t')).join('\n') + '\n');
  const desc = path.join(dir, 'desc.json');
  fs.writeFileSync(
    desc,
    JSON.stringify({
      title: 't',
      run: 'r',
      how: 'h',
      rows: Object.fromEntries(rows.map(([id]) => [id, { defect: id, where: 'w', miss: 'reason' }])),
    }),
  );
  const out = path.join(dir, 'DEFECTS.md');
  const scores = path.join(dir, 'scores.json');
  const extra: string[] = [];
  if (withScores) {
    const sc = spawnSync(process.execPath, [score, dir, '--out', scores], { encoding: 'utf8' });
    assert.equal(sc.status, 0, sc.stderr);
    extra.push(scores);
  }
  const r = spawnSync(
    'python3',
    [path.join(repo, 'scripts/web-proof/defects-md.py'), tsv, desc, out, ...extra],
    {
      encoding: 'utf8',
    },
  );
  return { r, md: fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '' };
};
const score = path.join(repo, 'scripts/web-proof/score-defects.mjs');

describe('web planted defects (defects-md.py)', () => {
  it('a defect whose page did not load is an error, not caught', () => {
    const { r, md } = run([
      ['caught-one', 'fail', 'fail', 'fail'],
      ['never-loaded', 'error', 'error', 'error'],
    ]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(md, /\| never-loaded \|.*\| error \|/);
    assert.match(md, /\*\*1 of 1 judged defects caught\.\*\*/);
    assert.match(md, /1 not judged \(error/);
  });

  it('a build failure is an error, not caught', () => {
    const { md } = run([['broken-build', 'build-failed', '', '']]);
    assert.match(md, /\| broken-build \|.*\| error \|/);
    assert.match(md, /\*\*0 of 0 judged defects caught\.\*\*/);
  });

  it('a port page that did not render while the clean control rendered it is caught (the defect broke it)', () => {
    const { r, md } = run([['blank-port', 'blank', 'blank', 'blank']]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(md, /\| blank-port \|.*\| caught \| \(the page did not render\)/);
    assert.match(md, /\*\*1 of 1 judged defects caught\.\*\*/);
  });

  it('a harness failure next to a blank page is still an error', () => {
    const { md } = run([['mixed', 'blank', 'error', 'blank']]);
    assert.match(md, /\| mixed \|.*\| error \|/);
  });

  it('without a clean control a blank page is not counted: the script stops', () => {
    const { r } = run(
      [['blank-port', 'blank', 'blank', 'blank']],
      ['control-unmodified', 'blank', 'pass', 'pass'],
    );
    assert.notEqual(r.status, 0);
  });

  it('a failing comparison on a loaded page is still caught', () => {
    const { md } = run([['caught-one', 'fail', 'pass', 'pass']]);
    assert.match(md, /\| caught-one \|.*\| caught \|/);
  });

  it('a dirty control without scores stops: every row would look caught (#841)', () => {
    const { r } = run([['d', 'fail', 'pass', 'pass']], ['control-unmodified', 'fail', 'pass', 'pass']);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /score-defects\.mjs/);
  });

  it('with a dirty control a row is caught only by a check the control passes; the rest are already failing in control', () => {
    const { r, md } = run(
      [
        ['adds-pixel', 'fail', 'fail', 'pass'],
        ['structure-only', 'fail', 'pass', 'pass'],
        ['nothing', 'pass', 'pass', 'pass'],
      ],
      ['control-unmodified', 'fail', 'pass', 'pass'],
      true,
    );
    assert.equal(r.status, 0, r.stderr);
    assert.match(md, /\| control-unmodified \|.*\| not clean \|/);
    assert.match(md, /\| adds-pixel \|.*\| caught \|/);
    assert.match(md, /\| structure-only \|.*\| already failing in control \| not evidence/);
    assert.match(md, /\| nothing \|.*\| missed \| reason \|/);
    assert.match(md, /\*\*1 of 3 judged defects caught\.\*\* 1 of the others already failing in control/);
  });

  it('a clean control gives the same table with or without scores', () => {
    const rows = [
      ['caught-one', 'fail', 'pass', 'pass'],
      ['missed-one', 'pass', 'pass', 'pass'],
    ];
    assert.equal(run(rows, undefined, true).md, run(rows).md);
  });
});

// scripts/web-proof/score-defects.mjs reads the finest keys the control row has: kept reports, a failing column, or check verdicts
describe('web planted defects scored against the control (score-defects.mjs)', () => {
  const scoreDir = (tsv: string[][], files: Record<string, object> = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-wsd-'));
    fs.writeFileSync(path.join(dir, 'results.tsv'), `${tsv.map((r) => r.join('\t')).join('\n')}\n`);
    for (const [f, j] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), JSON.stringify(j));
    }
    const r = spawnSync(process.execPath, [score, dir, '--out', path.join(dir, 's.json')], {
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8'));
  };

  it('kept reports: a state the control fails cannot catch; another state can', () => {
    const fail = (...st: string[]) => ({
      states: Object.fromEntries(
        ['home', 'post'].map((n) => [n, { verdict: st.includes(n) ? 'fail' : 'pass' }]),
      ),
    });
    const s = scoreDir(
      [
        ['control-unmodified', 'fail', 'pass', 'pass'],
        ['on-home', 'fail', 'pass', 'pass'],
        ['on-post', 'fail', 'pass', 'pass'],
      ],
      {
        'control-unmodified/cmp-s.json': fail('home'),
        'on-home/cmp-s.json': fail('home'),
        'on-post/cmp-s.json': fail('home', 'post'),
      },
    );
    assert.equal(s.keys, 'reports');
    assert.equal(s.rows['on-home'].result, 'already-failing-in-control');
    assert.equal(s.rows['on-post'].result, 'caught');
    assert.deepEqual(s.rows['on-post'].beyond, ['cmp-s.json|post']);
  });

  it('a failing column (gatsby-to-astro) and a capture error', () => {
    const s = scoreDir([
      ['none', 'fail', 'fail', 'pass', 'home@d (structural), tags@d (pixel)'],
      ['same', 'fail', 'fail', 'pass', 'home@d (structural), tags@d (pixel)'],
      ['adds', 'fail', 'fail', 'pass', 'home@d (structural), tags@d (pixel), tags@p (pixel)'],
      ['stops', 'capture-error', '', '', 'no button'],
    ]);
    assert.equal(s.control, 'none');
    assert.equal(s.keys, 'failing');
    assert.equal(s.rows.same.result, 'already-failing-in-control');
    assert.deepEqual(s.rows.adds.beyond, ['tags@p (pixel)']);
    assert.equal(s.rows.stops.result, 'error');
  });

  it('check verdicts only, with a column of state names (jquery-to-react empadmin)', () => {
    const s = scoreDir([
      ['control-unchanged', 'home post', 'fail', 'pass', 'pass'],
      ['on-structure', 'home', 'fail', 'pass', 'pass'],
      ['on-pixel', 'home', 'fail', 'fail', 'pass'],
      ['blanked', 'home', 'blank', 'pass', 'pass'],
    ]);
    assert.equal(s.keys, 'checks');
    assert.equal(s.rows['on-structure'].result, 'already-failing-in-control');
    assert.deepEqual(s.rows['on-pixel'].beyond, ['check2|fail']);
    assert.equal(s.rows.blanked.result, 'caught');
  });

  it('a build-fail row is an error, not a failing column (cra-to-vite)', () => {
    const s = scoreDir([
      ['mutant', 'states', 'structural', 'pixel-default', 'pixel-strict', 'console'],
      ['control-unchanged', 'home login', 'pass', 'pass', 'pass', 'pass'],
      ['on-pixel', 'home', 'pass', 'fail', 'fail', 'pass'],
      ['nothing', 'home', 'pass', 'pass', 'pass', 'pass'],
      ['type-error', 'home', 'build-fail', 'build-fail', 'build-fail', 'build-fail'],
      ['older-runner', 'home', 'build-failed', 'build-failed', 'build-failed', ''],
    ]);
    assert.equal(s.keys, 'checks');
    assert.equal(s.rows['on-pixel'].result, 'caught');
    assert.equal(s.rows.nothing.result, 'missed');
    assert.equal(s.rows['type-error'].result, 'error');
    assert.equal(s.rows['older-runner'].result, 'error');
  });

  it('cra-to-vite run 51359313994 (no header line) scores 5 caught, 6 missed, 4 errors, as its DEFECTS.md', () => {
    const v = (x: string) => [x, x, x];
    const rows = [
      ['control-unchanged', 'home login', ...v('pass'), 'pass'],
      ...['api-env-not-in-build', 'api-env-old-prefix', 'process-env-shim'].map((n) => [
        n,
        'login-ok',
        ...v('error'),
        'fail',
      ]),
      ...[
        'reset-url-old-prefix',
        'public-url-left',
        'tilde-imports-dropped',
        'alias-missing',
        'template-title',
        'strict-mode-added',
      ].map((n) => [n, 'home', ...v('pass'), 'pass']),
      ['relative-base', 'home', ...v('blank'), 'pass'],
      ...[
        'camelcase-locals-missing',
        'viewport-meta-dropped',
        'global-css-after-modules',
        'public-fonts-missing',
      ].map((n) => [n, 'home', ...v('fail'), 'pass']),
      ['type-error', 'home', ...v('build-fail'), 'build-fail'],
    ];
    for (const tsv of [
      rows,
      [['mutant', 'states', 'structural', 'pixel-default', 'pixel-strict', 'console'], ...rows],
    ]) {
      const s = scoreDir(tsv);
      assert.equal(s.keys, 'checks');
      const n = (k: string) =>
        Object.values(s.rows as Record<string, { result: string }>).filter((x) => x.result === k).length;
      assert.deepEqual([n('caught'), n('missed'), n('error'), n('already-failing-in-control')], [5, 6, 4, 0]);
      assert.equal(s.rows['type-error'].result, 'error');
    }
  });
});
