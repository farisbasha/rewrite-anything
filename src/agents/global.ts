import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  type Action,
  BLOCK_END,
  BLOCK_START,
  MANAGED,
  upsertBlock,
  type Writer,
  writeManaged,
} from './files.js';

/**
 * `rwa setup --global`: a person's one-time step after `npm i -g rewrite-anything`. The package has no install
 * script, so after a global install nothing of rewrite-anything is in any agent's context and "migrate this app to
 * Fastify with rewrite-anything" alone did not reach the CLI (docs/agents.md). This writes a short user-level entry
 * that each agent loads in every project, saying: run `rwa setup` in the app's folder. The full rules still go into
 * the project, by `rwa setup` there. Locations, each from the agent's own docs:
 *
 * - Claude Code: `~/.claude/skills/<name>/SKILL.md`, "personal skills" (code.claude.com/docs/en/skills).
 * - Codex: `$HOME/.agents/skills`, the USER skill scope (learn.chatgpt.com/docs/build-skills), and the global
 *   `AGENTS.md` "in your Codex home directory (defaults to ~/.codex, unless you set CODEX_HOME)"
 *   (learn.chatgpt.com/docs/agent-configuration/agents-md).
 * - Gemini CLI: `~/.gemini/GEMINI.md`, the global context file (geminicli.com/docs/cli/gemini-md).
 *
 * Cursor and Copilot keep user-level rules in the editor's settings, not in a file: a hint says so.
 */

export const GLOBAL_AGENTS = ['claude', 'codex', 'gemini'] as const;
export type GlobalAgent = (typeof GLOBAL_AGENTS)[number];

export const GLOBAL_SKILL_NAME = 'rewrite-anything';

export const GLOBAL_DESCRIPTION =
  'Migrate, rewrite, port or upgrade an application with rewrite-anything (the rwa CLI, installed on this machine): it gives the steps, the rules and a judge that proves the port works like the original. Use whenever the user mentions rewrite-anything or rwa, e.g. "migrate this app to Fastify with rewrite-anything", "port this to Next.js with rwa", "rewrite this API in Rust with rewrite-anything".';

/** What every agent reads: the first commands, nothing that goes stale between versions. */
const body = (lead: string) => `# rewrite-anything

${lead} The \`rwa\` CLI is
installed on this machine (\`rewrite-anything\` is the same command). Do not port by hand: the CLI gives the steps.

1. In the app's folder run \`rwa setup --to <target>\`, with the target the request names (fastify, nextjs, laravel,
   swiftui, axum, ...). No target named: ask the user once. It writes the rules for the agent you run in and prints
   the commands to run next.
2. Run those commands in this same session: \`rwa assess\`, \`rwa start --to <target>\`, then \`rwa next\`.
3. Do the step \`rwa next\` prints, then run \`rwa next\` again. Ask the user only where it says a person decides:
   approving the plan, a waiver, a relock.

\`rwa\` not found: use \`npx -y rewrite-anything\` in its place. More: \`rwa --help\`.
`;

/** The skill body: the skill is loaded because the request matched it. */
export const GLOBAL_BODY = body(
  'The user asked to migrate, rewrite, port or upgrade an application with rewrite-anything.',
);

export function globalSkill(): string {
  // JSON quoting: the description has ": " in it, which a plain YAML scalar does not allow.
  return `---\nname: ${GLOBAL_SKILL_NAME}\ndescription: ${JSON.stringify(GLOBAL_DESCRIPTION)}\n---\n\n<!-- ${MANAGED} -->\n${GLOBAL_BODY}`;
}

/** The section for a user-level instruction file (Codex AGENTS.md, GEMINI.md): the same text. */
export function globalBlock(): string {
  return body(
    'When the user asks to migrate, rewrite, port or upgrade an application with rewrite-anything (or rwa), do this.',
  );
}

export interface GlobalOptions {
  /** auto (default): the agents whose user folder exists, else all three. Or a list. */
  agent?: string;
  /** The home folder; default RWA_AGENT_HOME, else the user's home. */
  home?: string;
  env?: NodeJS.ProcessEnv;
  dryRun?: boolean;
  force?: boolean;
  /** Remove what an earlier --global wrote (`rwa setup --global --undo`). */
  undo?: boolean;
}

export interface GlobalResult {
  home: string;
  agents: GlobalAgent[];
  from: string;
  actions: Action[];
  hints: string[];
}

export function agentHome(env: NodeJS.ProcessEnv = process.env): string {
  return path.resolve(env.RWA_AGENT_HOME || os.homedir());
}

interface Place {
  /** A whole skill file we own. */
  skills: string[];
  /** A marked section in a file the user owns. */
  blocks: string[];
  /** Its folder exists when the agent is installed. */
  marker: string;
}

function places(agent: GlobalAgent, home: string, env: NodeJS.ProcessEnv): Place {
  const skill = (root: string) => path.join(root, 'skills', GLOBAL_SKILL_NAME, 'SKILL.md');
  if (agent === 'claude') {
    const dir = path.join(home, '.claude');
    return { skills: [skill(dir)], blocks: [], marker: dir };
  }
  if (agent === 'codex') {
    // CODEX_HOME is honoured only when no test home is given, so a scratch home never reaches the real one.
    const codexHome = env.CODEX_HOME && !env.RWA_AGENT_HOME ? env.CODEX_HOME : path.join(home, '.codex');
    return {
      skills: [skill(path.join(home, '.agents'))],
      blocks: [path.join(codexHome, 'AGENTS.md')],
      marker: codexHome,
    };
  }
  const dir = path.join(home, '.gemini');
  return { skills: [], blocks: [path.join(dir, 'GEMINI.md')], marker: dir };
}

function chooseGlobal(
  spec: string | undefined,
  home: string,
  env: NodeJS.ProcessEnv,
): { agents: GlobalAgent[]; from: string; hints: string[] } {
  const hints: string[] = [];
  if (spec && spec.trim().toLowerCase() !== 'auto') {
    const asked = spec
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const list = asked.includes('all') ? [...GLOBAL_AGENTS] : asked;
    const agents: GlobalAgent[] = [];
    for (const a of list) {
      if ((GLOBAL_AGENTS as readonly string[]).includes(a)) agents.push(a as GlobalAgent);
      else if (a === 'cursor' || a === 'copilot') hints.push(editorHint(a));
      else throw new Error(`unknown agent "${a}" (claude, codex, gemini, cursor, copilot, all)`);
    }
    return { agents, from: `--agent ${spec}`, hints };
  }
  const found = GLOBAL_AGENTS.filter((a) => fs.existsSync(places(a, home, env).marker));
  if (found.length) return { agents: found, from: 'their folders are in your home', hints };
  return { agents: [...GLOBAL_AGENTS], from: 'no agent folder found in your home: wrote all', hints };
}

function editorHint(a: 'cursor' | 'copilot'): string {
  return a === 'cursor'
    ? 'Cursor keeps user rules in its settings (Settings > Rules), not in a file: run rwa setup in each project instead.'
    : 'Copilot keeps user instructions in the VS Code settings, not in a file this can write: run rwa setup in each project instead.';
}

/** Takes the marked section out of a file the user owns; deletes the file when nothing else is left. */
function removeBlock(w: Writer, file: string): void {
  const rel = path.relative(w.dir, file);
  if (!fs.existsSync(file)) return void w.actions.push({ file: rel, kind: 'unchanged', note: 'not there' });
  const cur = fs.readFileSync(file, 'utf8');
  const a = cur.indexOf(BLOCK_START);
  const b = cur.indexOf(BLOCK_END);
  if (a < 0 || b < a)
    return void w.actions.push({ file: rel, kind: 'unchanged', note: 'no rewrite-anything section' });
  const next = `${cur.slice(0, a).trimEnd()}\n${cur.slice(b + BLOCK_END.length).trimStart()}`.trim();
  if (!w.dryRun) {
    if (next) fs.writeFileSync(file, `${next}\n`);
    else fs.rmSync(file);
  }
  w.actions.push({
    file: rel,
    kind: 'updated',
    note: next ? 'removed the rewrite-anything section' : 'removed',
  });
}

/** Deletes a skill we wrote (it carries the managed marker); a skill of the user's is left alone. */
function removeSkill(w: Writer, file: string): void {
  const rel = path.relative(w.dir, file);
  if (!fs.existsSync(file)) return void w.actions.push({ file: rel, kind: 'unchanged', note: 'not there' });
  if (!fs.readFileSync(file, 'utf8').includes(MANAGED))
    return void w.actions.push({ file: rel, kind: 'skipped', note: 'not written by rewrite-anything' });
  if (!w.dryRun) {
    fs.rmSync(file);
    const dir = path.dirname(file);
    if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  }
  w.actions.push({ file: rel, kind: 'updated', note: 'removed' });
}

/** `rwa setup --global`: the user-level entry for each agent; `--undo` takes it out again. */
export function setupGlobal(o: GlobalOptions = {}): GlobalResult {
  const env = o.env ?? process.env;
  const home = path.resolve(o.home ?? agentHome(env));
  const { agents, from, hints } = chooseGlobal(o.agent, home, env);
  const w: Writer = { dir: home, dryRun: !!o.dryRun, force: !!o.force, actions: [] };
  for (const a of agents) {
    const p = places(a, home, env);
    for (const f of p.skills) o.undo ? removeSkill(w, f) : writeManaged(w, f, globalSkill());
    for (const f of p.blocks) o.undo ? removeBlock(w, f) : upsertBlock(w, f, globalBlock());
  }
  if (!o.undo && o.agent === undefined) hints.push(editorHint('cursor'), editorHint('copilot'));
  return { home, agents, from, actions: w.actions, hints };
}

/** Whether a user-level entry is in place for any agent (the help line about --global is shown until it is). */
export function hasGlobalSetup(env: NodeJS.ProcessEnv = process.env): boolean {
  const home = agentHome(env);
  return GLOBAL_AGENTS.some((a) => {
    const p = places(a, home, env);
    return (
      p.skills.some((f) => fs.existsSync(f)) ||
      p.blocks.some((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(BLOCK_START))
    );
  });
}
