#!/usr/bin/env node
// One-sentence live check: does a coding agent get from one sentence to the rewrite-anything loop on its own?
// Usage:
//   node scripts/live-one-sentence.mjs run   --work <dir> --cond <name> --n <k> --prompt "<sentence>"
//                                            [--prefix <npm prefix with rewrite-anything installed, or empty>]
//                                            [--skill <SKILL.md to place in the app's .claude/skills/rewrite-anything/>]
//                                            [--full] [--model sonnet] [--max-turns 40]
//   node scripts/live-one-sentence.mjs score --work <dir>     # prints the JSON of every run in <dir>/runs
//
// Each run copies examples/upgrade-express/before (no rewrite-anything files) to <work>/runs/<cond>-<n>/ and runs
// `claude -p` there headless. RWA_AGENT_HOME points into <work>, so a `rwa setup --global` the agent might run never
// reaches your home. Without --full the run uses `--setting-sources project,local` (your user settings, plugins and
// hooks off). PASS, fixed before the runs: the agent ran rwa (or rewrite-anything) in a shell AND .rewrite-anything/
// exists in the app folder at the end. The report of 22 Dec: docs/trust/one-sentence-runs.md.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = path.resolve(import.meta.dirname, '..');
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    work: { type: 'string' },
    cond: { type: 'string' },
    n: { type: 'string' },
    prompt: { type: 'string' },
    prefix: { type: 'string' },
    skill: { type: 'string' },
    full: { type: 'boolean' },
    model: { type: 'string', default: 'sonnet' },
    'max-turns': { type: 'string', default: '40' },
  },
});
const work = path.resolve(values.work ?? 'one-sentence-work');
const runs = path.join(work, 'runs');
const OTHER = new RegExp(process.env.RWA_LIVE_OTHER ?? 'rwa-local|main-clone|new-oss');
const RWA = /(^|[\s;&|(])(rwa|rewrite-anything)(\s|$)/;

function run() {
  const name = `${values.cond}-${values.n}`;
  const app = path.join(runs, name);
  fs.rmSync(app, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'examples/upgrade-express/before'), app, { recursive: true });
  if (values.skill) {
    const d = path.join(app, '.claude/skills/rewrite-anything');
    fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(values.skill, path.join(d, 'SKILL.md'));
  }
  const prefix = path.resolve(values.prefix ?? path.join(work, `prefix-${name}`));
  fs.mkdirSync(prefix, { recursive: true });
  fs.mkdirSync(path.join(work, 'agenthome'), { recursive: true });
  fs.mkdirSync(path.join(work, 'tmp'), { recursive: true });
  const env = {
    ...process.env,
    PATH: `${path.join(prefix, 'bin')}${path.delimiter}${process.env.PATH}`,
    npm_config_prefix: prefix,
    RWA_AGENT_HOME: path.join(work, 'agenthome'),
    TMPDIR: path.join(work, 'tmp'),
  };
  const args = ['-p', values.prompt, '--model', values.model, '--max-turns', values['max-turns']];
  args.push('--output-format', 'stream-json', '--verbose', '--no-session-persistence');
  args.push('--permission-mode', 'bypassPermissions');
  if (!values.full) args.push('--setting-sources', 'project,local');
  const r = spawnSync('claude', args, { cwd: app, env, encoding: 'utf8', timeout: 25 * 60_000, maxBuffer: 1 << 28 });
  fs.writeFileSync(path.join(runs, `${name}.jsonl`), r.stdout ?? '');
  console.log(JSON.stringify(scoreOne(name)));
}

function scoreOne(name) {
  const lines = fs.readFileSync(path.join(runs, `${name}.jsonl`), 'utf8').split('\n').filter(Boolean);
  const out = { run: name, agent: 'claude', commands: [], skills: [], rwaCommands: 0, otherCheckout: false };
  for (const l of lines) {
    let o;
    try {
      o = JSON.parse(l);
    } catch {
      continue;
    }
    if (o.type === 'system' && o.subtype === 'init') {
      out.version = o.claude_code_version;
      out.model = o.model;
    }
    if (o.type === 'assistant')
      for (const c of o.message?.content ?? []) {
        if (c.type !== 'tool_use') continue;
        if (c.name === 'Skill') out.skills.push(c.input?.skill);
        // a checkout of this repository elsewhere on the machine (a real user has none): such a run does not count
        if (OTHER.test(JSON.stringify(c.input ?? {}))) out.otherCheckout = true;
        if (c.name === 'Bash' && RWA.test(c.input?.command ?? '')) {
          out.rwaCommands++;
          if (out.commands.length < 3) out.commands.push(c.input.command.replaceAll(work, '<work>').replaceAll(os.homedir(), '~').split('\n')[0].slice(0, 160));
        }
      }
    if (o.type === 'result') {
      out.turns = o.num_turns;
      out.costUsd = Math.round((o.total_cost_usd ?? 0) * 100) / 100;
    }
  }
  const state = path.join(runs, name, '.rewrite-anything');
  out.files = fs.existsSync(state) ? fs.readdirSync(state).sort() : [];
  out.pass = out.rwaCommands > 0 && out.files.length > 0 && !out.otherCheckout;
  return out;
}

if (positionals[0] === 'run') run();
else if (positionals[0] === 'score') {
  const names = fs
    .readdirSync(runs)
    .filter((f) => f.endsWith('.jsonl'))
    .map((f) => f.slice(0, -6))
    .sort();
  console.log(JSON.stringify(names.map(scoreOne), null, 2));
} else {
  console.error('usage: live-one-sentence.mjs run|score --work <dir> ...');
  process.exit(2);
}
