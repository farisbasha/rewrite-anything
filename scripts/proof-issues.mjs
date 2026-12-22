#!/usr/bin/env node
// Failure issues and quiet-time markers for scheduled proofs (docs/proof-freshness.md).
//   proof-issues.mjs report <added.jsonl> --packs <packs-dir> [--repo owner/name] [--dry-run]
//       one line per ledger entry written by the publish step ({report, pack, kind, result, entry}); for a failing scheduled
//       entry opens ONE issue per pack (label proof-failed, mentions the maintainers); a passing entry closes it again.
//       No issue when the pack's newest maintainer proof of the same application and surface already failed with every
//       finding kind this run has (a known failure, not a regression); the ledger folder is read from the line's report path
//   proof-issues.mjs sweep --ledger <dir> --packs <packs-dir> [--repo owner/name] [--dry-run]
//       writes <pack>/unmaintained.json when the open issue got no maintainer comment for 60 days, <pack>/archived.json
//       after 180, and removes the markers when the issue is closed or answered
// `decide`, `sweep`, `findingKinds` and `knownFailure` are pure and exported for tests; only `main` talks to GitHub (through the gh CLI).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const LABEL = 'proof-failed';
export const UNMAINTAINED_DAYS = 60;
export const ARCHIVED_DAYS = 180;
const DAY = 86_400_000;

/** Maintainer handles from a pack.yaml text (no YAML dependency: the manifest keeps them in a plain list). */
export function maintainersOf(yamlText) {
  const m = /^maintainers:\s*\n((?:\s+-\s*\S+.*\n?)+)/m.exec(yamlText);
  if (!m) return [];
  return [...m[1].matchAll(/-\s*([A-Za-z0-9-]+)/g)].map((x) => x[1]);
}

/**
 * What failed in a proof report, as a set of kinds that stay the same from run to run: `<category>[:<detail>]@<severity>`
 * for each finding that is not waived (the detail is the id's last part after the category, such as the header name), and
 * `result:<id>@<status>` for a result that did not pass and has no findings (screens of web and mobile proofs).
 */
export function findingKinds(report) {
  const kinds = new Set();
  for (const r of report?.results ?? []) {
    if (r.status === 'pass') continue;
    const findings = (r.metrics?.findings ?? []).filter((f) => !f.waiver);
    for (const f of findings) {
      const cat = f.category ?? 'finding';
      const detail = typeof f.id === 'string' ? new RegExp(`:${cat}:([^:]+)$`).exec(f.id)?.[1] : undefined;
      kinds.add(`${cat}${detail ? `:${detail}` : ''}@${f.severity}`);
    }
    if (findings.length === 0) kinds.add(`result:${r.id}@${r.status}`);
  }
  return kinds;
}

/**
 * A scheduled failure is known when the baseline (the newest maintainer proof of the same pack, application and surface)
 * failed too, and every kind of this run was already among the baseline's. Anything new, a run that could not run, or a
 * failure with nothing to compare is not known.
 */
export function knownFailure(e) {
  if (e.result !== 'fail' || e.baseline?.result !== 'fail' || !e.kinds?.length) return false;
  const before = new Set(e.baseline.kinds ?? []);
  return e.kinds.every((k) => before.has(k));
}

/**
 * The newest `prove` entry of the pack in a ledger folder with the same application and surface as `meta`, other than the
 * entry `self` ("<pack>/<folder>"), that is not a pull request's port and was not cancelled: {result, kinds, entry} or null.
 */
export function baselineOf(ledger, meta, self) {
  const dir = path.join(ledger, meta.pack);
  let best = null;
  for (const folder of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    if (`${meta.pack}/${folder}` === self) continue;
    const metaFile = path.join(dir, folder, 'meta.json');
    if (!fs.existsSync(metaFile)) continue;
    const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    if (m.kind !== 'prove' || m.result === 'cancelled' || m.port?.pr) continue;
    if ((m.app ?? null) !== (meta.app ?? null) || (m.surface ?? m.mode) !== (meta.surface ?? meta.mode)) continue;
    if (best && Date.parse(best.recorded) >= Date.parse(m.recorded)) continue;
    best = { recorded: m.recorded, result: m.result, entry: `${meta.pack}/${folder}`, file: path.join(dir, folder, m.report?.file ?? 'report.json') };
  }
  if (!best) return null;
  const kinds = fs.existsSync(best.file) ? [...findingKinds(JSON.parse(fs.readFileSync(best.file, 'utf8')))] : [];
  return { result: best.result, kinds, entry: best.entry };
}

/**
 * entries: [{pack, kind, result, kinds?, baseline?}] from one publish run; open: Map pack -> issue number (open
 * proof-failed issues). Returns the actions to take: open at most one issue per pack, close the issue when a scheduled
 * proof passes again, and only note a known failure (see knownFailure) instead of opening an issue for it.
 */
export function decide(entries, open) {
  const actions = [];
  const seen = new Set();
  for (const e of entries) {
    if (e.kind === 'prove') continue; // a maintainer's own proof run is not a scheduled check
    if (seen.has(e.pack)) continue;
    seen.add(e.pack);
    if (e.result !== 'pass' && !open.has(e.pack) && knownFailure(e))
      actions.push({ type: 'known', pack: e.pack, kind: e.kind, baseline: e.baseline.entry });
    else if (e.result !== 'pass' && !open.has(e.pack)) actions.push({ type: 'open', pack: e.pack, kind: e.kind, result: e.result });
    if (e.result === 'pass' && open.has(e.pack)) actions.push({ type: 'close', pack: e.pack, issue: open.get(e.pack) });
  }
  return actions;
}

/**
 * issues: [{pack, number, created, maintainerCommentAt?, state}] ; existing: Set of "<pack>/<marker>" files present.
 * Returns {write: [{pack, marker, since, issue}], remove: ["<pack>/<marker>"]}.
 */
export function sweep(issues, existing, now = new Date()) {
  const write = [];
  const remove = new Set(existing);
  for (const i of issues) {
    if (i.state !== 'open') continue;
    const quietSince = Date.parse(i.maintainerCommentAt ?? i.created);
    const quiet = (now.getTime() - quietSince) / DAY;
    const want = quiet >= ARCHIVED_DAYS ? ['unmaintained', 'archived'] : quiet >= UNMAINTAINED_DAYS ? ['unmaintained'] : [];
    for (const marker of want) {
      remove.delete(`${i.pack}/${marker}`);
      if (!existing.has(`${i.pack}/${marker}`))
        write.push({ pack: i.pack, marker, since: new Date(quietSince + (marker === 'archived' ? ARCHIVED_DAYS : UNMAINTAINED_DAYS) * DAY).toISOString(), issue: i.number });
    }
  }
  return { write, remove: [...remove].sort() };
}

const gh = (args, input) => {
  const r = spawnSync('gh', args, { encoding: 'utf8', input });
  if (r.status !== 0) throw new Error(`gh ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
};

function openIssues(repo) {
  const list = JSON.parse(gh(['issue', 'list', '--repo', repo, '--label', LABEL, '--state', 'open', '--limit', '100', '--json', 'number,title,createdAt']));
  return list.map((i) => ({ number: i.number, pack: /^\[([a-z0-9-]+)\]/.exec(i.title)?.[1], created: i.createdAt })).filter((i) => i.pack);
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const flag = (n, d) => (rest.includes(`--${n}`) ? rest[rest.indexOf(`--${n}`) + 1] : d);
  const dry = rest.includes('--dry-run');
  const repo = flag('repo', process.env.GITHUB_REPOSITORY ?? 'farisbasha/rewrite-anything');
  const packs = flag('packs', 'packs');
  if (cmd === 'report') {
    const entries = fs
      .readFileSync(rest[0], 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l))
      .map((e) => {
        // the report path is <ledger>/<pack>/<folder>/report.json (the publish step's `rwa ledger add` line)
        if (e.kind === 'prove' || e.result !== 'fail' || !e.report || !e.entry) return e;
        try {
          const entryDir = path.dirname(e.report);
          const ledger = path.dirname(path.dirname(entryDir));
          const meta = JSON.parse(fs.readFileSync(path.join(entryDir, 'meta.json'), 'utf8'));
          const kinds = [...findingKinds(JSON.parse(fs.readFileSync(e.report, 'utf8')))];
          return { ...e, kinds, baseline: baselineOf(ledger, meta, e.entry) };
        } catch (err) {
          console.log(`${e.pack}: could not compare with the newest proof (${err.message}), treated as new`);
          return e;
        }
      });
    const open = new Map(openIssues(repo).map((i) => [i.pack, i.number]));
    for (const a of decide(entries, open)) {
      if (a.type === 'open') {
        const handles = maintainersOf(fs.readFileSync(path.join(packs, a.pack, 'pack.yaml'), 'utf8')).map((h) => `@${h}`);
        const title = `[${a.pack}] scheduled ${a.kind} proof ${a.result === 'fail' ? 'failed' : 'could not run'}`;
        const body = `The scheduled ${a.kind} proof of **${a.pack}** ${a.result === 'fail' ? 'did not pass' : 'could not run'}. The pack is shown as demoted until a proof passes again (\`rwa ledger show ${a.pack}\`; run: ${process.env.RUN_URL ?? 'see the ledger'}).\n\n${handles.join(' ')} please look: fix the port or the pack, or say here why the proof should change. With no maintainer answer for ${UNMAINTAINED_DAYS} days the pack is flagged \`unmaintained\`, after ${ARCHIVED_DAYS} days \`archived\`.\n\nThis issue closes by itself when a proof passes again.`;
        console.log(`${dry ? 'would open' : 'open'}: ${title}`);
        if (!dry) {
          spawnSync('gh', ['label', 'create', LABEL, '--repo', repo, '--color', 'B60205', '--description', 'A scheduled proof did not pass'], { encoding: 'utf8' });
          gh(['issue', 'create', '--repo', repo, '--title', title, '--label', LABEL, '--body', body]);
        }
      } else if (a.type === 'known') {
        console.log(`known failure, no issue: ${a.pack} (${a.kind}) fails with the same finding kinds as its newest proof ${a.baseline}`);
      } else {
        console.log(`${dry ? 'would close' : 'close'}: #${a.issue} (${a.pack} passes again)`);
        if (!dry) gh(['issue', 'close', String(a.issue), '--repo', repo, '--comment', `The scheduled proof of ${a.pack} passes again. Closing.`]);
      }
    }
  } else if (cmd === 'sweep') {
    const ledger = flag('ledger', 'proofs');
    const issues = openIssues(repo).map((i) => {
      const handles = new Set(maintainersOf(fs.readFileSync(path.join(packs, i.pack, 'pack.yaml'), 'utf8')).map((h) => h.toLowerCase()));
      const comments = JSON.parse(gh(['issue', 'view', String(i.number), '--repo', repo, '--json', 'comments'])).comments;
      const mine = comments.filter((c) => handles.has(String(c.author?.login).toLowerCase())).map((c) => c.createdAt).sort();
      return { ...i, state: 'open', maintainerCommentAt: mine.at(-1) };
    });
    const existing = new Set();
    for (const p of fs.existsSync(ledger) ? fs.readdirSync(ledger) : [])
      for (const m of ['unmaintained', 'archived']) if (fs.existsSync(path.join(ledger, p, `${m}.json`))) existing.add(`${p}/${m}`);
    const { write, remove } = sweep(issues, existing);
    for (const w of write) {
      console.log(`${dry ? 'would write' : 'write'} ${w.pack}/${w.marker}.json`);
      if (!dry) fs.writeFileSync(path.join(ledger, w.pack, `${w.marker}.json`), `${JSON.stringify({ since: w.since, issue: w.issue }, null, 2)}\n`);
    }
    for (const r of remove) {
      console.log(`${dry ? 'would remove' : 'remove'} ${r}.json`);
      if (!dry) fs.rmSync(path.join(ledger, `${r}.json`));
    }
  } else {
    console.error('usage: proof-issues.mjs report <added.jsonl> | sweep [--ledger <dir>] [--packs <dir>] [--repo o/n] [--dry-run]');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
