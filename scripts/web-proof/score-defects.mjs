#!/usr/bin/env node
// Scores the planted defects of a web mutants run against its control row (#841): a defect is caught only through failing
// results the control (the unchanged port, judged the same way) does not have. One whose failures are all failures of the
// control too is "already failing in control": not evidence, not caught. Rule and keys: src/core/packs/defect-control.ts.
//
//   node scripts/web-proof/score-defects.mjs <mutants-dir> [--control <row>] [--keys reports|failing|checks] [--out scores.json]
//
// <mutants-dir> is what web-mutants.yml uploads (work/mutants): results.tsv and, per row, the reports `verdict_of` keeps
// (<row>/cmp-*.json) or a local run's <row>/judge/<viewport>/<check>.json. The finest keys the control row has are used:
//   reports  one key per (report, state) that fails: a (check, viewport, state)
//   failing  the last column of results.tsv, `state@viewport (check), ...` (gatsby-to-astro's mutants.sh)
//   checks   only the verdict per check of results.tsv: a check the control fails catches nothing
// The control row is --control, else the first of control-unmodified, control-unchanged, none, baseline-unmodified. A row whose build or capture
// failed, or with an `error` verdict, is an error, as in defects-md.py. Needs `npm run build`.
// Writes scores.json for `defects-md.py <results.tsv> <desc.json> <out.md> <scores.json>` and prints one row per defect.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = path.resolve(import.meta.dirname, '../..');
const { scoreAgainstControl, webReportKeys, failingColumnKeys, checkVerdictKeys } = await import(
  path.join(root, 'dist/src/core/packs/defect-control.js')
);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { control: { type: 'string' }, keys: { type: 'string' }, out: { type: 'string' } },
});
const dir = path.resolve(positionals[0] ?? '');
const tsv = path.join(dir, 'results.tsv');
if (!positionals[0] || !fs.existsSync(tsv)) {
  console.error('usage: score-defects.mjs <mutants-dir with results.tsv> [--control row] [--keys reports|failing|checks] [--out file]');
  process.exit(2);
}
// A row whose build or capture failed carries that word in its verdict cells instead of a verdict: `build-failed` (most
// runners), `build-fail` (cra-to-vite), `build-error`, `capture-error`. These are verdict cells, never a failing column.
const NOT_RUN = new Set(['build-fail', 'build-failed', 'build-error', 'capture-error']);
const VERDICTS = new Set(['pass', 'fail', 'blank', 'error', '', ...NOT_RUN]);
const lines = fs
  .readFileSync(tsv, 'utf8')
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => l.split('\t'));
// A header line (`defect ...`, or cra-to-vite's `mutant states structural ...`) has no verdict cell; its last column name
// would otherwise read as a failing column.
const isHeader = (p, i) => p[0] === 'defect' || (i === 0 && !p.slice(1).some((c) => VERDICTS.has(c)));
const rows = lines.filter((p, i) => !isHeader(p, i));
const control = values.control ?? ['control-unmodified', 'control-unchanged', 'none', 'baseline-unmodified'].find((n) => rows.some((r) => r[0] === n));
const controlRow = rows.find((r) => r[0] === control);
if (!controlRow) {
  console.error(`no control row (${values.control ?? 'control-unmodified, control-unchanged, none or baseline-unmodified'}) in ${tsv}`);
  process.exit(2);
}

const reportFiles = (name) => {
  const d = path.join(dir, name);
  if (!fs.existsSync(d)) return [];
  const out = fs
    .readdirSync(d)
    .filter((f) => /^cmp-.*\.json$/.test(f));
  const judge = path.join(d, 'judge');
  if (fs.existsSync(judge))
    for (const f of fs.readdirSync(judge, { recursive: true }))
      if (String(f).endsWith('.json')) out.push(path.join('judge', String(f)));
  return out.sort();
};
/** the verdict cells of a row (after the name and a leading column of state names, if any), then its failing column if it has one */
const split = (r) => {
  let cells = r.slice(1);
  if (cells.length > 2 && !VERDICTS.has(cells[0]) && VERDICTS.has(cells[1])) cells = cells.slice(1);
  const last = cells.length > 1 && !VERDICTS.has(cells[cells.length - 1]) ? cells[cells.length - 1] : undefined;
  return { verdicts: last === undefined ? cells : cells.slice(0, -1), failing: last };
};
const hasFailingColumn = rows.some((r) => split(r).failing !== undefined);
const mode = values.keys ?? (reportFiles(control).length ? 'reports' : hasFailingColumn ? 'failing' : 'checks');
if (!['reports', 'failing', 'checks'].includes(mode)) {
  console.error('--keys takes reports, failing or checks');
  process.exit(2);
}

const isError = (r) => split(r).verdicts.some((c) => c === 'error' || NOT_RUN.has(c));
/** the failing keys of a row, or undefined when that row has no data at this level */
const keysOf = (r) => {
  if (mode === 'reports') {
    const files = reportFiles(r[0]);
    if (!files.length) return undefined;
    return files.flatMap((f) => {
      try {
        return webReportKeys(f, JSON.parse(fs.readFileSync(path.join(dir, r[0], f), 'utf8')));
      } catch {
        return [`${f}|unreadable`];
      }
    });
  }
  const { verdicts, failing } = split(r);
  if (mode === 'failing') return failingColumnKeys(failing ?? '');
  return checkVerdictKeys(
    verdicts.map((_, i) => `check${i + 1}`),
    verdicts,
  );
};

if (isError(controlRow)) {
  console.error(`the control row ${control} is an error (${controlRow.slice(1).join(' ')}): nothing can be scored against it`);
  process.exit(1);
}
const controlKeys = keysOf(controlRow);
if (!controlKeys) {
  console.error(`the control row ${control} has no ${mode} data`);
  process.exit(1);
}
const scores = { schema: 'rewrite-anything/web-defect-scores@0', control, keys: mode, controlKeys: controlKeys.length, rows: {} };
const counts = { caught: 0, missed: 0, 'already-failing-in-control': 0, error: 0 };
for (const r of rows) {
  if (r[0] === control) continue;
  let entry;
  if (isError(r)) entry = { result: 'error' };
  else {
    const keys = keysOf(r);
    if (!keys) entry = { result: 'error', why: `no ${mode} data kept for this row` };
    else {
      const s = scoreAgainstControl(controlKeys, keys);
      entry = { result: s.result, beyond: s.beyond.slice(0, 20), beyondCount: s.beyond.length, shared: s.shared.length };
    }
  }
  scores.rows[r[0]] = entry;
  counts[entry.result]++;
  console.log(
    [r[0], entry.result, entry.beyondCount ?? '', entry.shared ?? '', (entry.beyond ?? []).slice(0, 4).join(', ') || entry.why || ''].join('\t'),
  );
}
console.error(
  `control ${control}: ${controlKeys.length} failing key(s) (${mode}); caught ${counts.caught}, already failing in control ${counts['already-failing-in-control']}, missed ${counts.missed}, error ${counts.error}`,
);
if (values.out) fs.writeFileSync(path.resolve(values.out), `${JSON.stringify(scores, null, 2)}\n`);
