import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';

// scripts/api-proof/defects-md.mjs writes DEFECTS.md from results/mutants.json. A defect counts as caught only through finding
// ids the control run (baseline-unmodified) does not have (#841).
const repo = path.resolve(import.meta.dirname, '../..');
const script = path.join(repo, 'scripts/api-proof/defects-md.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-api-dmd-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const defects = [
  { id: 'adds', defect: 'x', file: 'a.ts', old: 'a', new: 'b' },
  {
    id: 'same',
    defect: 'y',
    file: 'a.ts',
    old: 'a',
    new: 'c',
    missReason: 'its request is not in the corpus',
  },
];
function pair(name: string, mutants: object[], extra: object = {}, findings?: Record<string, string[]>) {
  const d = path.join(tmp, name);
  fs.mkdirSync(path.join(d, 'rig'), { recursive: true });
  fs.mkdirSync(path.join(d, 'results'), { recursive: true });
  fs.writeFileSync(path.join(d, 'proof.json'), JSON.stringify({ id: name, outDir: 'results' }));
  fs.writeFileSync(path.join(d, 'rig/mutants.json'), JSON.stringify({ defects }));
  fs.writeFileSync(
    path.join(d, 'results/mutants.json'),
    JSON.stringify({ schema: 'rewrite-anything/seeded-defects@0', ...extra, mutants }),
  );
  for (const [id, ids] of Object.entries(findings ?? {})) {
    fs.mkdirSync(path.join(d, 'kept', id), { recursive: true });
    fs.writeFileSync(
      path.join(d, 'kept', id, 'findings.json'),
      JSON.stringify({ findings: ids.map((x) => ({ id: x, summary: x })) }),
    );
  }
  return d;
}
const run = (d: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [script, d, ...args], { encoding: 'utf8' });
  return {
    r,
    md: fs.existsSync(path.join(d, 'DEFECTS.md')) ? fs.readFileSync(path.join(d, 'DEFECTS.md'), 'utf8') : '',
  };
};
const raw = [
  { id: 'baseline-unmodified', caught: true, findings: 1, firstFinding: 'vary differs' },
  { id: 'adds', caught: true, findings: 2, firstFinding: 'vary differs' },
  { id: 'same', caught: true, findings: 1, firstFinding: 'vary differs' },
];

describe('api planted defects (defects-md.mjs)', () => {
  it('an older results file with a dirty baseline is refused without the kept findings', () => {
    const { r } = run(pair('refused', raw));
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /baseline run is not clean.*--findings-dir/);
  });

  it('with the kept findings each defect is counted beyond the baseline', () => {
    const d = pair(
      'rescored',
      raw,
      {},
      {
        'baseline-unmodified': ['response:s1:header:vary'],
        adds: ['response:s1:header:vary', 'response:s2:status'],
        same: ['response:s1:header:vary'],
      },
    );
    const { r, md } = run(d, '--findings-dir', path.join(d, 'kept'));
    assert.equal(r.status, 0, r.stderr);
    assert.match(
      md,
      /\| adds \|.*\| caught \| 1 finding\(s\): \(beyond the baseline\) response:s2:status \|/,
    );
    assert.match(
      md,
      /\| same \|.*\| already failing in control \| not evidence: its 1 finding\(s\) are all in the control run too/,
    );
    assert.match(md, /\*\*1 of 2 caught\.\*\* 1 of the others fail only where the control run fails too/);
  });

  it('a results file mutants.mjs already scored against the baseline is used as it is', () => {
    const scored = [
      raw[0],
      { id: 'adds', caught: true, findings: 1, firstFinding: 'status differs', rawFindings: 2 },
      {
        id: 'same',
        caught: false,
        findings: 0,
        firstFinding: '',
        alreadyFailingInControl: true,
        sharedWithControl: 1,
      },
    ];
    const { r, md } = run(pair('scored', scored, { countedBeyondBaseline: true }));
    assert.equal(r.status, 0, r.stderr);
    assert.match(md, /\| adds \|.*\| caught \| 1 finding\(s\): status differs \|/);
    assert.match(md, /\| same \|.*\| already failing in control \|/);
  });

  it('a clean baseline: caught as reported, a miss with its reason', () => {
    const clean = [
      { id: 'baseline-unmodified', caught: false, findings: 0, firstFinding: '' },
      { id: 'adds', caught: true, findings: 2, firstFinding: 'status differs' },
      { id: 'same', caught: false, findings: 0, firstFinding: '' },
    ];
    const { r, md } = run(pair('clean', clean));
    assert.equal(r.status, 0, r.stderr);
    assert.match(md, /\| same \|.*\| missed \| its request is not in the corpus \|/);
    assert.match(md, /\*\*1 of 2 caught\.\*\*\n/);
  });
});
