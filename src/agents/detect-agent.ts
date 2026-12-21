import fs from 'node:fs';
import path from 'node:path';

import { AGENTS, type Agent, parseAgents } from './init.js';

/**
 * Which coding agent runs this command, from the variables each agent sets in the shell it runs commands in. Only
 * exact names with a source are used (docs/agents.md, "How setup finds your agent"): a prefix such as CODEX_* also
 * matches plugins of other agents (a Claude Code session can carry CODEX_COMPANION_SESSION_ID), and
 * TERM_PROGRAM=vscode is set by VS Code and by every editor built on it, so it never decides alone.
 */
const MARKERS: { agent: Agent; names: string[] }[] = [
  // "Set to 1 in subprocesses Claude Code spawns" (code.claude.com/docs/en/env-vars)
  { agent: 'claude', names: ['CLAUDECODE'] },
  // "sets the GEMINI_CLI=1 environment variable in the subprocess's environment" (gemini-cli docs/tools/shell.md)
  { agent: 'gemini', names: ['GEMINI_CLI'] },
  // openai/codex: CODEX_THREAD_ID (protocol/src/shell_environment.rs), CODEX_SANDBOX and
  // CODEX_SANDBOX_NETWORK_DISABLED (core/src/spawn.rs)
  { agent: 'codex', names: ['CODEX_THREAD_ID', 'CODEX_SANDBOX', 'CODEX_SANDBOX_NETWORK_DISABLED'] },
  // "Use the CURSOR_AGENT environment variable in your shell config to detect when..." (Cursor docs, agent terminal)
  { agent: 'cursor', names: ['CURSOR_AGENT'] },
];

export interface AgentChoice {
  agents: Agent[];
  /** Why: the variable, the files found, or "not sure". */
  from: string;
  sure: boolean;
}

/** The agent this process runs under, from its environment; undefined when no marker is set. */
export function runningAgent(
  env: NodeJS.ProcessEnv = process.env,
): { agent: Agent; from: string } | undefined {
  for (const m of MARKERS) {
    const name = m.names.find((n) => env[n]);
    if (name) return { agent: m.agent, from: name };
  }
  return undefined;
}

/**
 * `--agent auto` (the default of `rwa setup`): the running agent, else the agents whose files are in the project,
 * else all of them. Any other value is a list for parseAgents.
 */
export function chooseAgents(
  spec: string | undefined,
  dir: string,
  env: NodeJS.ProcessEnv = process.env,
): AgentChoice {
  if (spec && spec.trim().toLowerCase() !== 'auto')
    return { agents: parseAgents(spec), from: `--agent ${spec}`, sure: true };
  const run = runningAgent(env);
  if (run) return { agents: [run.agent], from: `running inside it (${run.from})`, sure: true };
  const found = detectAgents(dir);
  if (found.length) return { agents: found, from: 'their files are already in the project', sure: false };
  const vscode =
    env.TERM_PROGRAM === 'vscode' ? ' (TERM_PROGRAM=vscode: VS Code or an editor built on it)' : '';
  return {
    agents: [...AGENTS],
    from: `not sure which agent runs this${vscode}: wrote the files of all`,
    sure: false,
  };
}

/** Agents whose files already exist in the project. */
export function detectAgents(root: string): Agent[] {
  const has = (f: string) => fs.existsSync(path.join(root, f));
  const found = new Set<Agent>();
  if (has('CLAUDE.md') || has('.claude') || has('.mcp.json')) found.add('claude');
  if (has('.cursor') || has('.cursorrules')) found.add('cursor');
  if (has('AGENTS.md') || has('.codex')) found.add('codex');
  if (has('.github/copilot-instructions.md') || has('.vscode/mcp.json')) found.add('copilot');
  if (has('GEMINI.md') || has('.gemini')) found.add('gemini');
  return AGENTS.filter((a) => found.has(a));
}
