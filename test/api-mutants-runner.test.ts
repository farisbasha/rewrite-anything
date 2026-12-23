import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';

// scripts/api-proof/mutants.mjs without Docker: a stub rig (every command succeeds) and a stub `rwa` that writes a
// findings.json with one finding when the port's marker file says a defect is planted.
const root = path.resolve(import.meta.dirname, '../..');
const runner = path.join(root, 'scripts/api-proof/mutants.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-mutants-runner-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function pair(name: string, table: object, files: Record<string, string>) {
  const d = path.join(tmp, name);
  fs.mkdirSync(path.join(d, 'rig'), { recursive: true });
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(d, 'port', f)), { recursive: true });
    fs.writeFileSync(path.join(d, 'port', f), text);
  }
  fs.writeFileSync(
    path.join(d, 'proof.json'),
    JSON.stringify({ config: 'c.api.json', portDir: 'port', outDir: 'results' }),
  );
  fs.writeFileSync(path.join(d, 'c.api.json'), '{}');
  // the rig records the folder it was asked to build, so the stub CLI can read the planted port
  fs.writeFileSync(
    path.join(d, 'rig/rig.sh'),
    `#!/bin/bash\n[ "$1" = build-new ] && [ -n "$2" ] && echo "$2" > "${d}/built"\nexit 0\n`,
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(d, 'rig/mutants.json'),
    JSON.stringify({ schema: 'rewrite-anything/seeded-defect-patches@0', ...table }),
  );
  return d;
}

const stub = path.join(tmp, 'rwa-stub.mjs');
fs.writeFileSync(
  stub,
  `import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[process.argv.indexOf('--out') + 1];
const pairDir = path.dirname(process.argv[process.argv.indexOf('--config') + 1]);
const built = fs.readFileSync(path.join(pairDir, 'built'), 'utf8').trim();
const planted = fs.readFileSync(path.join(built, 'app/a.php'), 'utf8').includes('DEFECT');
fs.writeFileSync(path.join(out, 'findings.json'), JSON.stringify({ findings: planted ? [{ summary: 'differs' }] : [] }));
`,
);
// a port whose untouched run is not clean (#841): every run has the finding `h:vary`; DEFECT adds `d:status`, SAME adds nothing new
const dirtyStub = path.join(tmp, 'rwa-dirty-stub.mjs');
fs.writeFileSync(
  dirtyStub,
  `import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[process.argv.indexOf('--out') + 1];
const pairDir = path.dirname(process.argv[process.argv.indexOf('--config') + 1]);
const built = fs.readFileSync(path.join(pairDir, 'built'), 'utf8').trim();
const text = fs.readFileSync(path.join(built, 'app/a.php'), 'utf8');
const findings = [{ id: 'response:s1:header:vary', summary: 'vary differs' }, { id: 'response:s1:waived', summary: 'w', waiver: 'x' }];
if (text.includes('DEFECT')) findings.push({ id: 'response:s2:status', summary: 'status differs' });
fs.writeFileSync(path.join(out, 'findings.json'), JSON.stringify({ findings }));
`,
);
const runIt = (d: string, cli = stub) =>
  spawnSync(process.execPath, [runner, d, '--no-up', '--out', path.join(d, 'out.json')], {
    encoding: 'utf8',
    env: { ...process.env, RWA: `${process.execPath} ${cli}` },
  });

describe('api-proof mutants.mjs', () => {
  it('a run where every defect is an error exits 1 and writes no result', () => {
    const d = pair(
      'all-errors',
      { defects: [{ id: 'a', defect: 'x', file: 'a.php', old: 'nope', new: 'DEFECT' }] },
      { 'app/a.php': 'ok' },
    );
    const r = runIt(d);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /ERROR a: file src\/a\.php does not exist/);
    assert.ok(!fs.existsSync(path.join(d, 'out.json')));
  });

  it('`root: "."` names files from the port folder (a port without src/), and a caught defect exits 0', () => {
    const d = pair(
      'root-dot',
      { root: '.', defects: [{ id: 'a', defect: 'x', file: 'app/a.php', old: 'ok', new: 'DEFECT' }] },
      { 'app/a.php': 'ok' },
    );
    const r = runIt(d);
    assert.equal(r.status, 0, r.stderr);
    const res = JSON.parse(fs.readFileSync(path.join(d, 'out.json'), 'utf8'));
    assert.deepEqual(
      res.mutants.map((m: { id: string; caught: boolean }) => [m.id, m.caught]),
      [
        ['baseline-unmodified', false],
        ['a', true],
      ],
    );
  });

  it('with a dirty baseline a defect is caught only through findings beyond it; one that adds none is already failing in control', () => {
    const d = pair(
      'dirty-baseline',
      {
        root: '.',
        defects: [
          { id: 'adds', defect: 'x', file: 'app/a.php', old: 'ok', new: 'DEFECT' },
          { id: 'same', defect: 'y', file: 'app/a.php', old: 'ok', new: 'SAME' },
        ],
      },
      { 'app/a.php': 'ok' },
    );
    const r = runIt(d, dirtyStub);
    // the baseline is not clean: still a result that differs from what was expected (exit 2), never a silent pass
    assert.equal(r.status, 2, r.stderr);
    const res = JSON.parse(fs.readFileSync(path.join(d, 'out.json'), 'utf8'));
    assert.equal(res.countedBeyondBaseline, true);
    const by = Object.fromEntries(res.mutants.map((m: { id: string }) => [m.id, m]));
    assert.equal(by['baseline-unmodified'].caught, true);
    assert.equal(by.adds.caught, true);
    assert.equal(by.adds.findings, 1);
    assert.equal(by.adds.firstFinding, 'status differs');
    assert.deepEqual(by.adds.beyondControlIds, ['response:s2:status']);
    assert.equal(by.adds.rawFindings, 2);
    assert.equal(by.same.caught, false);
    assert.equal(by.same.alreadyFailingInControl, true);
    assert.equal(by.same.rawCaught, true);
    assert.equal(by.same.sharedWithControl, 1);
    assert.match(r.stderr, /same: ALREADY FAILING IN CONTROL/);
    assert.match(r.stderr, /caught 1 of 2 \(1 already failing in control: not evidence\)/);
  });
});
