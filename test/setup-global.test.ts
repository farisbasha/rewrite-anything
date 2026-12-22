import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { parse } from 'yaml';

import { BLOCK_START, MANAGED } from '../src/agents/files.js';
import {
  agentHome,
  GLOBAL_DESCRIPTION,
  GLOBAL_SKILL_NAME,
  globalBlock,
  globalSkill,
  hasGlobalSetup,
  setupGlobal,
} from '../src/agents/global.js';
import { GLOBAL_TIP, HELP } from '../src/cli-help.js';

const repo = path.resolve(import.meta.dirname, '../..');
const cli = path.join(repo, 'dist/src/cli.js');
const home = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-global-'));
const read = (d: string, f: string) => fs.readFileSync(path.join(d, f), 'utf8');
const exists = (d: string, f: string) => fs.existsSync(path.join(d, f));
const CLAUDE_SKILL = '.claude/skills/rewrite-anything/SKILL.md';
const AGENTS_SKILL = '.agents/skills/rewrite-anything/SKILL.md';

describe('rwa setup --global', () => {
  it('the skill is named for what the person says and starts with rwa setup', () => {
    const s = globalSkill();
    const front = parse(s.split('---\n')[1]);
    assert.deepEqual(front, { name: GLOBAL_SKILL_NAME, description: GLOBAL_DESCRIPTION });
    assert.ok(s.includes(MANAGED));
    assert.match(GLOBAL_DESCRIPTION, /migrate this app to Fastify with rewrite-anything/);
    assert.match(GLOBAL_DESCRIPTION, /\brwa\b/);
    assert.ok(GLOBAL_DESCRIPTION.length < 1024, 'skill descriptions are cut in listings');
    assert.match(s, /rwa setup --to <target>/);
    assert.match(s, /npx -y rewrite-anything/);
    assert.match(globalBlock(), /^# rewrite-anything\n\nWhen the user asks/);
  });

  it('writes the entry of every agent into a fresh home, and nothing outside it', () => {
    const h = home();
    const r = setupGlobal({ home: h, agent: 'all', env: {} });
    assert.deepEqual(r.agents, ['claude', 'codex', 'gemini']);
    assert.equal(read(h, CLAUDE_SKILL), globalSkill());
    assert.equal(read(h, AGENTS_SKILL), globalSkill());
    assert.match(read(h, '.codex/AGENTS.md'), /rwa setup --to <target>/);
    assert.match(read(h, '.gemini/GEMINI.md'), /rwa setup --to <target>/);
    for (const a of r.actions) assert.ok(!a.file.startsWith('..'), a.file);
    assert.equal(hasGlobalSetup({ RWA_AGENT_HOME: h }), true);
  });

  it('auto: only the agents whose folder is in the home; none: all', () => {
    const h = home();
    fs.mkdirSync(path.join(h, '.gemini'));
    const r = setupGlobal({ home: h, env: {} });
    assert.deepEqual(r.agents, ['gemini']);
    assert.equal(exists(h, CLAUDE_SKILL), false);
    assert.match(r.hints.join('\n'), /Cursor keeps user rules in its settings/);
    assert.deepEqual(setupGlobal({ home: home(), env: {} }).agents, ['claude', 'codex', 'gemini']);
  });

  it("keeps the person's own text and refreshes only its section", () => {
    const h = home();
    fs.mkdirSync(path.join(h, '.codex'));
    fs.writeFileSync(path.join(h, '.codex/AGENTS.md'), '# my rules\n\nUse tabs.\n');
    setupGlobal({ home: h, agent: 'codex', env: {} });
    const once = read(h, '.codex/AGENTS.md');
    assert.match(once, /^# my rules\n\nUse tabs\.\n/);
    const again = setupGlobal({ home: h, agent: 'codex', env: {} });
    assert.equal(read(h, '.codex/AGENTS.md'), once);
    assert.ok(again.actions.every((a) => a.kind === 'unchanged'));
  });

  it("leaves a skill of the person's alone unless --force", () => {
    const h = home();
    fs.mkdirSync(path.dirname(path.join(h, CLAUDE_SKILL)), { recursive: true });
    fs.writeFileSync(path.join(h, CLAUDE_SKILL), 'mine\n');
    const r = setupGlobal({ home: h, agent: 'claude', env: {} });
    assert.equal(r.actions[0].kind, 'skipped');
    assert.equal(read(h, CLAUDE_SKILL), 'mine\n');
    setupGlobal({ home: h, agent: 'claude', env: {}, force: true });
    assert.equal(read(h, CLAUDE_SKILL), globalSkill());
  });

  it('--undo takes out what it wrote and keeps the rest', () => {
    const h = home();
    fs.mkdirSync(path.join(h, '.gemini'));
    fs.writeFileSync(path.join(h, '.gemini/GEMINI.md'), '# mine\n');
    setupGlobal({ home: h, agent: 'all', env: {} });
    const r = setupGlobal({ home: h, agent: 'all', env: {}, undo: true });
    assert.equal(exists(h, CLAUDE_SKILL), false);
    assert.equal(exists(h, '.claude/skills/rewrite-anything'), false);
    assert.equal(exists(h, AGENTS_SKILL), false);
    assert.equal(exists(h, '.codex/AGENTS.md'), false);
    assert.equal(read(h, '.gemini/GEMINI.md'), '# mine\n');
    assert.ok(!read(h, '.gemini/GEMINI.md').includes(BLOCK_START));
    assert.ok(r.actions.some((a) => a.note === 'removed'));
    assert.equal(hasGlobalSetup({ RWA_AGENT_HOME: h }), false);
  });

  it('--undo never deletes a skill it did not write', () => {
    const h = home();
    fs.mkdirSync(path.dirname(path.join(h, CLAUDE_SKILL)), { recursive: true });
    fs.writeFileSync(path.join(h, CLAUDE_SKILL), 'mine\n');
    const r = setupGlobal({ home: h, agent: 'claude', env: {}, undo: true });
    assert.equal(r.actions[0].kind, 'skipped');
    assert.equal(read(h, CLAUDE_SKILL), 'mine\n');
  });

  it('--dry-run writes nothing', () => {
    const h = home();
    const r = setupGlobal({ home: h, agent: 'all', env: {}, dryRun: true });
    assert.ok(r.actions.length >= 4);
    assert.deepEqual(fs.readdirSync(h), []);
  });

  it('CODEX_HOME moves the Codex AGENTS.md, but never under a test home', () => {
    const h = home();
    const codexHome = path.join(h, 'elsewhere');
    setupGlobal({ home: h, agent: 'codex', env: { CODEX_HOME: codexHome } });
    assert.equal(exists(codexHome, 'AGENTS.md'), true);
    const t = home();
    const real = path.join(home(), 'real-codex');
    setupGlobal({ agent: 'codex', env: { RWA_AGENT_HOME: t, CODEX_HOME: real } });
    assert.equal(exists(t, '.codex/AGENTS.md'), true);
    assert.equal(fs.existsSync(real), false);
    assert.equal(agentHome({ RWA_AGENT_HOME: t }), t);
  });

  it('cursor and copilot get a hint, unknown agents an error', () => {
    const r = setupGlobal({ home: home(), agent: 'cursor,copilot', env: {} });
    assert.deepEqual(r.agents, []);
    assert.equal(r.hints.length, 2);
    assert.throws(() => setupGlobal({ home: home(), agent: 'notepad', env: {} }), /unknown agent/);
  });

  it('the CLI writes into RWA_AGENT_HOME, and the help tip goes once it is set up', () => {
    const h = home();
    const env = { ...process.env, RWA_AGENT_HOME: h, NO_COLOR: '1' };
    const help = spawnSync(process.execPath, [cli, '--help'], { env, encoding: 'utf8' });
    assert.ok(help.stdout.includes(GLOBAL_TIP));
    assert.match(HELP, /rwa setup --global/);
    const r = spawnSync(process.execPath, [cli, 'setup', '--global', '--agent', 'claude', '--json'], {
      env,
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).home, h);
    assert.equal(read(h, CLAUDE_SKILL), globalSkill());
    const after = spawnSync(process.execPath, [cli, '--help'], { env, encoding: 'utf8' });
    assert.ok(!after.stdout.includes(GLOBAL_TIP));
  });
});
