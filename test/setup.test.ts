import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { chooseAgents, runningAgent } from '../src/agents/detect-agent.js';
import { renderNextSteps, rwaCommand, setup } from '../src/agents/setup.js';
import { AGENT_START, HELP } from '../src/cli-help.js';

const repo = path.resolve(import.meta.dirname, '../..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-setup-'));
const read = (d: string, f: string) => fs.readFileSync(path.join(d, f), 'utf8');
const expressApp = () => {
  const d = tmp();
  fs.writeFileSync(
    path.join(d, 'package.json'),
    JSON.stringify({ name: 'notes', main: 'server.js', dependencies: { express: '4.21.2' } }),
  );
  fs.writeFileSync(
    path.join(d, 'server.js'),
    "const app = require('express')();\napp.get('/notes', (q, s) => s.json([]));\n",
  );
  return d;
};

describe('rwa setup finds the agent it runs in', () => {
  it('reads only the exact variables each agent documents', () => {
    assert.equal(runningAgent({ CLAUDECODE: '1' })?.agent, 'claude');
    assert.equal(runningAgent({ GEMINI_CLI: '1' })?.agent, 'gemini');
    assert.equal(runningAgent({ CODEX_THREAD_ID: 't-1' })?.agent, 'codex');
    assert.equal(runningAgent({ CODEX_SANDBOX: 'seatbelt' })?.agent, 'codex');
    assert.equal(runningAgent({ CURSOR_AGENT: '1' })?.agent, 'cursor');
    // a plugin of another agent, and the terminal of any VS Code based editor, decide nothing
    assert.equal(runningAgent({ CODEX_COMPANION_SESSION_ID: 'x' }), undefined);
    assert.equal(runningAgent({ TERM_PROGRAM: 'vscode' }), undefined);
    // inside Claude Code with a Codex plugin: Claude Code
    assert.equal(runningAgent({ CLAUDECODE: '1', CODEX_COMPANION_SESSION_ID: 'x' })?.agent, 'claude');
  });

  it('auto: the running agent, else the project files, else every agent', () => {
    const d = tmp();
    assert.deepEqual(chooseAgents('auto', d, { CLAUDECODE: '1' }).agents, ['claude']);
    const none = chooseAgents(undefined, d, { TERM_PROGRAM: 'vscode' });
    assert.deepEqual(none.agents, ['claude', 'cursor', 'codex', 'copilot', 'gemini']);
    assert.equal(none.sure, false);
    assert.match(none.from, /TERM_PROGRAM=vscode/);
    fs.writeFileSync(path.join(d, 'GEMINI.md'), '# mine\n');
    assert.deepEqual(chooseAgents('auto', d, {}).agents, ['gemini']);
    assert.deepEqual(chooseAgents('cursor,codex', d, { CLAUDECODE: '1' }).agents, ['cursor', 'codex']);
    assert.throws(() => chooseAgents('notepad', d, {}), /unknown agent/);
  });

  it('calls rwa by name only when it is on PATH outside a one-off npx run', () => {
    const bin = tmp();
    fs.writeFileSync(path.join(bin, 'rwa'), '');
    assert.equal(rwaCommand({ PATH: bin }, '/usr/lib/node_modules/rewrite-anything/dist/src/cli.js'), 'rwa');
    assert.equal(rwaCommand({ PATH: tmp() }, '/x/cli.js'), 'npx -y rewrite-anything');
    assert.equal(rwaCommand({ PATH: bin, npm_command: 'exec' }, '/x/cli.js'), 'npx -y rewrite-anything');
    assert.equal(
      rwaCommand({ PATH: bin }, '/home/u/.npm/_npx/ab12/node_modules/.bin/rwa'),
      'npx -y rewrite-anything',
    );
  });
});

describe('rwa setup', () => {
  it('in Claude Code: kernel, MCP entry, the rwa-loop skill and the pack skill, then the next steps', () => {
    const d = expressApp();
    const r = setup({ dir: d, to: 'fastify', env: { CLAUDECODE: '1' }, command: 'rwa' });
    assert.deepEqual(r.choice.agents, ['claude']);
    assert.match(read(d, 'CLAUDE.md'), /K1 Run `rwa next`/);
    assert.deepEqual(JSON.parse(read(d, '.mcp.json')).mcpServers['rewrite-anything'].args, [
      '-y',
      'rewrite-anything',
      'mcp',
    ]);
    const skill = read(d, '.claude/skills/rwa-loop/SKILL.md');
    assert.match(skill, /^---\nname: rwa-loop\n/);
    assert.match(skill, /Starting from one sentence/);
    assert.match(skill, /K10/);
    // a checkout holds every pack, so the pack skill is copied
    assert.equal(r.pack, 'express-to-fastify');
    assert.ok(fs.existsSync(path.join(d, '.claude/skills/rewrite-anything-express-to-fastify/SKILL.md')));
    assert.ok(!fs.existsSync(path.join(d, 'AGENTS.md')), 'only the running agent');
    assert.deepEqual(r.next, ['rwa assess', 'rwa start --to fastify', 'rwa next']);
    const out = renderNextSteps(r);
    assert.match(out, /^NEXT, in this same session/);
    assert.match(out, / {2}rwa start --to fastify\n/);
    assert.match(out, /K4 Never change thresholds/);
    // run again: nothing changes, the user's own text stays
    fs.appendFileSync(path.join(d, 'CLAUDE.md'), '\nmy notes\n');
    const again = setup({ dir: d, to: 'fastify', env: { CLAUDECODE: '1' }, command: 'rwa' });
    assert.ok(
      again.actions.every((a) => a.kind === 'unchanged'),
      JSON.stringify(again.actions),
    );
    assert.match(read(d, 'CLAUDE.md'), /my notes/);
  });

  it('without a target: assess, then ask for the target; npx when rwa is not installed', () => {
    const d = expressApp();
    const r = setup({ dir: d, env: { GEMINI_CLI: '1', PATH: '' } });
    assert.deepEqual(r.choice.agents, ['gemini']);
    assert.match(read(d, 'GEMINI.md'), /rwa next/);
    assert.equal(JSON.parse(read(d, '.gemini/settings.json')).mcpServers['rewrite-anything'].command, 'npx');
    assert.equal(r.command, 'npx -y rewrite-anything');
    assert.deepEqual(r.next, [
      'npx -y rewrite-anything assess',
      'npx -y rewrite-anything start --to <target the user named>',
      'npx -y rewrite-anything next',
    ]);
    assert.match(renderNextSteps(r), /write "npx -y rewrite-anything" wherever the rules say "rwa"/);
  });

  it('a pack this install does not have is a note, not an error; a started migration goes to rwa next', () => {
    const d = expressApp();
    const r = setup({ dir: d, to: 'no-such-target', env: { CLAUDECODE: '1' }, command: 'rwa', dryRun: true });
    assert.equal(r.pack, undefined);
    assert.ok(!fs.existsSync(path.join(d, 'CLAUDE.md')), 'dry run');
    fs.mkdirSync(path.join(d, '.rewrite-anything'));
    fs.writeFileSync(path.join(d, '.rewrite-anything/journal.jsonl'), '');
    const s = setup({ dir: d, env: { CLAUDECODE: '1' }, command: 'rwa', dryRun: true });
    assert.equal(s.started, true);
    assert.deepEqual(s.next, ['rwa next']);
  });

  it('the help, the README and llms.txt open with the same steps for agents', () => {
    assert.ok(HELP.indexOf(AGENT_START) > 0 && HELP.indexOf(AGENT_START) < HELP.indexOf('Usage'));
    for (const f of ['README.md', 'llms.txt']) {
      const t = read(repo, f);
      const at = t.indexOf('rwa setup --to <target>');
      assert.ok(at > 0, `${f} has no agent block`);
      assert.ok(at < t.indexOf('## How it works'), `${f}: the agent block is not before "How it works"`);
    }
  });
});
