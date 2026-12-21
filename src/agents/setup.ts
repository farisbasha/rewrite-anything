import fs from 'node:fs';
import path from 'node:path';

import { detectStacks } from '../core/detect/engine.js';
import { buildPlan } from '../core/detect/plan.js';
import { hasMigration } from '../core/harness/layout.js';
import { packDir } from '../mcp/packs.js';
import { type AgentChoice, chooseAgents } from './detect-agent.js';
import type { Action } from './files.js';
import { initAgents } from './init.js';
import { COLD_START, kernelText } from './kernel.js';

export interface SetupOptions {
  dir: string;
  /** auto (default), or a list for parseAgents. */
  agent?: string;
  /** The target the user named; picks the pack whose skill is copied. */
  to?: string;
  cli?: string;
  dryRun?: boolean;
  force?: boolean;
  env?: NodeJS.ProcessEnv;
  /** How to call rwa in the next steps; default: `rwa` when it is on PATH, else `npx -y rewrite-anything`. */
  command?: string;
}

export interface SetupResult {
  choice: AgentChoice;
  actions: Action[];
  hints: string[];
  pack?: string;
  started: boolean;
  /** The commands to run now, in this session. */
  next: string[];
  /** How to call the CLI here. */
  command: string;
}

/** `rwa` when the command resolves on PATH outside a one-off npx run, else `npx -y rewrite-anything`. */
export function rwaCommand(env: NodeJS.ProcessEnv = process.env, argv1 = process.argv[1] ?? ''): string {
  const viaNpx = env.npm_command === 'exec' || /[\\/]_npx[\\/]/.test(argv1);
  if (viaNpx) return 'npx -y rewrite-anything';
  const exts = process.platform === 'win32' ? ['.cmd', '.exe', ''] : [''];
  for (const d of (env.PATH ?? '').split(path.delimiter).filter(Boolean))
    for (const e of exts) if (fs.existsSync(path.join(d, `rwa${e}`))) return 'rwa';
  return 'npx -y rewrite-anything';
}

/** The pack for <detected stack> -> `to`, when this install has it. */
function packFor(dir: string, to: string, hints: string[]): string | undefined {
  const plan = buildPlan(detectStacks(dir), { to, root: dir });
  const target = plan.stacks.flatMap((s) => s.targets).find((t) => t.to === to && t.pack);
  if (!target?.pack) return undefined;
  if (!packDir(target.pack.id)) {
    hints.push(
      `Pack ${target.pack.id} (${target.pack.status}) is not in this install; rwa next gives its rules through the stack playbooks. A checkout of the repository has every pack.`,
    );
    return undefined;
  }
  return target.pack.id;
}

/**
 * `rwa setup`: sets rewrite-anything up for the agent that runs it (or the agents of the project, or all), writes the
 * kernel, the MCP entry and, for Claude Code, the rwa-loop skill and the pack skill, then says what to run next in
 * the same session. Nothing is started and the user's own text is never overwritten.
 */
export function setup(o: SetupOptions): SetupResult {
  const dir = path.resolve(o.dir);
  const env = o.env ?? process.env;
  const choice = chooseAgents(o.agent, dir, env);
  const hints: string[] = [];
  const pack = o.to ? packFor(dir, o.to, hints) : undefined;
  const r = initAgents({
    dir,
    agents: choice.agents,
    packs: pack ? [pack] : [],
    cli: o.cli,
    dryRun: o.dryRun,
    force: o.force,
    loopSkill: true,
  });
  const command = o.command ?? rwaCommand(env);
  const started = hasMigration(dir);
  const next = started
    ? [`${command} next`]
    : [`${command} assess`, `${command} start --to ${o.to ?? '<target the user named>'}`, `${command} next`];
  return { choice, actions: r.actions, hints: [...hints, ...r.hints], pack, started, next, command };
}

/** What the agent reads after `rwa setup`: the next commands first, then the rules it works by. */
export function renderNextSteps(r: SetupResult): string {
  const lines = [
    'NEXT, in this same session (the CLI works now; MCP tools and skills load when the agent restarts):',
    ...r.next.map((c) => `  ${c}`),
    r.started
      ? 'A migration is already started here: rwa next says where it stands.'
      : 'Take the target from the user\'s request ("migrate this app to Fastify" -> fastify). No target named: ask once.',
    'Then run rwa next after every step. Ask the user only when it says a person decides (plan approval, a waiver, a relock).',
  ];
  if (r.command !== 'rwa')
    lines.push(`rwa is not on PATH here: write "${r.command}" wherever the rules say "rwa".`);
  return `${lines.join('\n')}\n\nRULES (also written to the agent files above)\n\n${COLD_START}\n${kernelText()}`;
}
