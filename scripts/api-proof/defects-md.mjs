#!/usr/bin/env node
// Writes <proof-dir>/DEFECTS.md from rig/mutants.json (the planted defects) and results/mutants.json (what the hosted run found).
//   node scripts/api-proof/defects-md.mjs examples/api-express-to-fastify [--run <actions run url>] [--args "--no-probes --noise-runs 0"]
// A missed defect needs a missReason in the table; a caught one lists the first finding the proof reported.
//   ... --rerun <results file> --label "<heading>" --run <url> [--args "..."] [--why "<one paragraph>"]
// appends a NEW section for a later run (the file of the first run and its table stay as they are): per defect the
// first result, the new one, and what the proof reported. The new run's results file is kept next to the first.
// A defect is caught only through finding ids the control run (baseline-unmodified) does not have (#841). A results file written
// by mutants.mjs since #841 is already scored so (`countedBeyondBaseline`); an older one with a dirty baseline is rescored from
// the kept findings (--findings-dir) or refused. A defect whose findings are all in the control run too is reported as
// "already failing in control": not evidence, not caught, still in the count of defects.
import fs from 'node:fs';
import path from 'node:path';

const { apiFindingKeys, scoreAgainstControl } = await import(
  path.join(path.resolve(import.meta.dirname, '../..'), 'dist/src/core/packs/defect-control.js')
);

const argv = process.argv.slice(2);
const opt = (n) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? '.');
const proof = JSON.parse(fs.readFileSync(path.join(dir, 'proof.json'), 'utf8'));
const table = JSON.parse(fs.readFileSync(path.join(dir, 'rig/mutants.json'), 'utf8'));
const rerun = opt('rerun');
// with --findings-dir (the kept findings.json of every defect and of the baseline), a defect counts as caught only
// through finding ids the untouched port's run did not have: a dirty baseline then cannot make every defect "caught"
const findingsDir = opt('findings-dir');
// steps seen to differ in runs where their code was not touched (no noise run with --noise-runs 0): never counted
const unstable = (opt('unstable') ?? '').split(',').filter(Boolean);
const countedIds = (id) => {
  const f = path.join(findingsDir, id, 'findings.json');
  if (!fs.existsSync(f)) return undefined;
  return apiFindingKeys(JSON.parse(fs.readFileSync(f, 'utf8')).findings ?? [], { unstableSteps: unstable });
};
/** Rescores a result of a run with a dirty baseline from the kept findings of every run (mutates m). */
const rescore = (m, baseIds) => {
  const mine = countedIds(m.id);
  if (!mine) throw new Error(`${m.id}: the baseline is not clean, and no kept findings to subtract it from`);
  const s = scoreAgainstControl(baseIds, mine);
  m.rawCaught = m.caught;
  m.rawFindings = m.findings;
  m.caught = s.result === 'caught';
  m.findings = s.beyond.length;
  m.sharedWithControl = s.shared.length;
  m.beyondBaselineIds = s.beyond.slice(0, 20);
  m.firstFinding = s.beyond.length ? `(beyond the baseline) ${s.beyond[0]}` : '';
  if (s.result === 'already-failing-in-control') m.alreadyFailingInControl = true;
};
/** caught | missed | already failing in control | error | not run */
const res = (m) =>
  !m ? 'not run' : m.caught === undefined ? 'error' : m.caught ? 'caught' : m.alreadyFailingInControl ? 'already failing in control' : 'missed';
const controlLine = (list) => {
  const n = list.filter((m) => m.alreadyFailingInControl).length;
  return n ? ` ${n} of the others fail only where the control run fails too (already failing in control): not evidence, not caught.` : '';
};
const results = JSON.parse(fs.readFileSync(path.join(dir, proof.outDir, 'mutants.json'), 'utf8'));
if (rerun) {
  const second = JSON.parse(fs.readFileSync(path.resolve(rerun), 'utf8'));
  const first = new Map(results.mutants.map((m) => [m.id, m]));
  const now = new Map(second.mutants.map((m) => [m.id, m]));
  const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const rows = [];
  const dirty = now.get('baseline-unmodified')?.caught === true && !second.countedBeyondBaseline;
  if (dirty && !findingsDir)
    throw new Error('the baseline run is not clean: pass --findings-dir <kept findings> to count each defect beyond it (#841)');
  const baseIds = dirty ? new Set(countedIds('baseline-unmodified') ?? []) : undefined;
  let c1 = 0;
  let c2 = 0;
  for (const d of table.defects) {
    const a = first.get(d.id);
    const b = now.get(d.id);
    if (!b || b.caught === undefined) throw new Error(`${d.id}: no result in ${rerun}`);
    if (dirty) rescore(b, baseIds);
    if (a?.caught) c1++;
    if (b.caught) c2++;
    const kind = (ids) =>
      [...new Set((ids ?? []).map((x) => [/^response:edges\//.test(x) && 'corpus (edges)', /:header:|:cookie:/.test(x) && 'judge (header)'].filter(Boolean).join(' + ') || 'other'))].join(', ');
    const said = b.caught && a && !a.caught ? `[${kind(b.beyondBaselineIds ?? [])}] ` : '';
    const said0 = b.caught
      ? `${b.findings} finding(s): ${b.firstFinding}`
      : b.alreadyFailingInControl
        ? `not evidence: its ${b.sharedWithControl ?? b.rawFindings} finding(s) are all in the control run too`
        : (d.missReason ?? b.missReason ?? '(missed: no reason written yet)');
    const pred = d.expectedCaught === false ? 'missed' : 'caught';
    rows.push(
      `| ${d.id} | ${res(a)} | ${pred} | ${res(b)}${b.caught !== a?.caught && a ? ' (flip)' : ''} | ${cell(said + said0)} |`,
    );
  }
  if (dirty) {
    second.baselineFindingIds = countedIds('baseline-unmodified');
    second.countedBeyondBaseline = true;
    fs.writeFileSync(path.resolve(rerun), `${JSON.stringify(second, null, 2)}\n`);
  }
  const base = now.get('baseline-unmodified');
  const section = `
## ${opt('label') ?? 'Second run'}

${opt('why') ?? ''}

Control run (untouched port, same arguments): ${base?.findings ?? '?'} finding(s)${base && base.caught === false ? '' : base ? `, NOT clean: ${cell(base?.firstFinding)}${base?.findings > 1 ? ' and the like' : ''}. Each defect below is counted as caught only through finding ids the control run did not have (the findings of every run are in the run's artifact)` : ' (NOT clean: read the raw result)'}.
${unstable.length ? `Not counted: ${unstable.map((u) => `\`${u}\``).join(', ')}, a step that differed in defect runs whose code it does not reach (the original orders articles created in the same second in no fixed order; no noise run was made, \`--noise-runs 0\`).\n` : ''}Predictions were committed before this run (\`expectedCaught\` and \`predictionNote\` in [rig/mutants.json](rig/mutants.json); the
first run's miss reasons moved to \`firstRunMissReason\` there). A flip says what made the difference: \`judge (header)\` (issue 467),
\`corpus (edges)\` (issue 468) or \`other\`. Raw
result: [${path.relative(dir, path.resolve(rerun))}](${path.relative(dir, path.resolve(rerun))}).

| Id | First run | Predicted | This run | What the proof reported, or why it missed |
|---|---|---|---|---|
${rows.join('\n')}

**First run ${c1} of ${table.defects.length} caught (the counts of the defects in this table); this run ${c2} of ${table.defects.length}.**${controlLine(table.defects.map((d) => now.get(d.id)).filter(Boolean))}

How it ran: [hosted run](${opt('run') ?? '?'}), \`api-mutants.yml\` on a GitHub-hosted ubuntu runner with Docker, \`rwa prove api ${opt('args') ?? '--no-probes --noise-runs 0'}\`.
`;
  fs.appendFileSync(path.join(dir, 'DEFECTS.md'), section);
  console.log(`${path.basename(dir)}: first ${c1}, this run ${c2} of ${table.defects.length}`);
  process.exit(0);
}
const byId = new Map(results.mutants.map((m) => [m.id, m]));
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const rows = [];
let caught = 0;
const base = byId.get('baseline-unmodified');
const dirtyBase = base?.caught === true && !results.countedBeyondBaseline;
if (dirtyBase) {
  // an older results file: its `caught` counts every finding, the baseline's included
  if (!findingsDir)
    throw new Error('the baseline run is not clean: pass --findings-dir <kept findings> to count each defect beyond it (#841)');
  const baseIds = countedIds('baseline-unmodified') ?? [];
  for (const d of table.defects) if (byId.get(d.id)?.caught !== undefined) rescore(byId.get(d.id), baseIds);
}
for (const d of table.defects) {
  const r = byId.get(d.id);
  if (!r || r.caught === undefined) throw new Error(`${d.id}: no result`);
  if (r.caught) caught++;
  else if (!r.alreadyFailingInControl && !d.missReason && !d.firstRunMissReason) throw new Error(`${d.id}: missed without a missReason`);
  const said = r.caught
    ? `${r.findings} finding(s): ${r.firstFinding}`
    : r.alreadyFailingInControl
      ? `not evidence: its ${r.sharedWithControl ?? r.rawFindings} finding(s) are all in the control run too${d.missReason ? `; ${d.missReason}` : ''}`
      : (d.missReason ?? d.firstRunMissReason);
  rows.push(`| ${d.id} | ${cell(d.defect)} | ${d.file} | ${res(r)} | ${cell(said)} |`);
}
const out = `# Planted defects: ${proof.id}

Fourteen realistic porting mistakes, planted one at a time in a copy of \`port/\`, the port rebuilt and restarted, the proof run
against the original, and the result recorded (runner: [scripts/api-proof/mutants.mjs](../../scripts/api-proof/mutants.mjs), table:
[rig/mutants.json](rig/mutants.json), raw result: [${proof.outDir}/mutants.json](${proof.outDir}/mutants.json)). "Caught" = the proof
reports at least one finding (not waived, not noise, not a cascade). The table was committed before the first run; no patch, threshold or
tolerance was changed after a result was seen. The reasons for a miss were written after the run and are in the \`missReason\` field.

A control run comes first: the untouched port, same arguments. It reported ${base?.findings ?? '?'} finding(s)${base && base.caught === false ? ', so a "caught" below is the defect, not flakiness' : base ? ', NOT clean: each defect below counts as caught only through finding ids the control run does not have; one whose findings are all in the control run too is "already failing in control", not evidence and not caught' : ' (NOT clean: read the raw result)'}.

| Id | Defect | File | Result | What the proof reported, or why it missed |
|---|---|---|---|---|
${rows.join('\n')}

**${caught} of ${table.defects.length} caught.**${controlLine(table.defects.map((d) => byId.get(d.id)))}

How it ran: ${opt('run') ? `[hosted run](${opt('run')}), ` : ''}\`api-mutants.yml\` on a GitHub-hosted ubuntu runner with Docker, \`rwa prove api ${opt('args') ?? '--no-probes --noise-runs 0'}\`.
Reproduce: \`scripts/api-proof/mutants.mjs examples/${path.basename(dir)}\` (Linux with Docker).
`;
fs.writeFileSync(path.join(dir, 'DEFECTS.md'), out);
console.log(`${path.basename(dir)}: ${caught}/${table.defects.length} caught`);
