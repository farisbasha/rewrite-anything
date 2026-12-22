# Use rewrite-anything with your agent

<!-- The block between the for-agents source markers is copied to the top of README.md (also the npm page) and
llms.txt by `rwa agents sync`. Edit it here only. -->

<!-- rwa:for-agents:source:start -->
**Using rewrite-anything on an app?** If you are a coding agent and the person named rewrite-anything (the npm package,
this repository, or "rwa") to migrate, port, rewrite or upgrade an app, run two commands in that app's folder:

```sh
npx -y rewrite-anything setup --to <target>   # the target from the request: fastify, nextjs, laravel, swiftui, axum, ...
rwa next                                       # after the commands setup prints; do the step, then run it again
```

`setup` writes the rules for the agent you run in and prints the commands to run next (`assess`, `start --to
<target>`, `next`). No `rwa` on PATH: write `npx -y rewrite-anything` in its place. Do not port by hand first. Ask the
person only where `rwa next` says a person decides: approving the plan, a waiver, a relock.
<!-- rwa:for-agents:source:end -->

Your coding agent does the migration; rewrite-anything tells it what to do next and judges the result. Every agent
talks to it the same way: the plain CLI (any agent with a shell can run `rwa next`) or the **MCP server** (`rwa mcp`,
stdio), which mirrors the same commands.

## Start with one sentence

Name rewrite-anything, nothing else to install: the agent sets itself up. Any of these:

- *"Migrate this app to Fastify using rewrite-anything."*
- *"Use the rewrite-anything npm package to migrate this app to Fastify."*
- *"Use github.com/farisbasha/rewrite-anything to migrate this app to Fastify."*
- *"Migrate this app to Fastify with https://www.npmjs.com/package/rewrite-anything."*
- Or `npm i -g rewrite-anything` first, then *"Migrate this app to Fastify with rewrite-anything."*

The agent finds the two-line start above in `rwa --help`, the npm page, the README, the repository's AGENTS.md or
llms.txt. `rwa setup` finds which agent runs it, writes that agent's files and prints what to run next, so the work
goes on in the same session: the CLI works at once, the MCP tools and skills are there after the next restart. Live
runs of every sentence: [the report](trust/one-sentence-runs.md) (Claude Code only so far).

After a global install nothing of rewrite-anything is in the agent's context (the package has no install script, on
purpose), so the agent has to look for the command itself. Claude Code did (`which rewrite-anything`, then
`rewrite-anything --help`) in every run of 22 Dec (Sonnet); on 21 Dec it did not, twice. For an agent that does not, or to be
sure, run this once per machine:

```
rwa setup --global          # a user-level entry for Claude Code, Codex and Gemini CLI; --undo removes it
```

It writes a short skill named `rewrite-anything` (Claude Code: `~/.claude/skills/`; Codex: `~/.agents/skills/`) and a
marked section in `~/.codex/AGENTS.md` (or `$CODEX_HOME`) and `~/.gemini/GEMINI.md`, each saying: in the app's folder
run `rwa setup --to <target>`, then follow what it prints. By default only for the agents whose folder is in your home
(none found: all three); `--agent claude,codex` picks; `--dry-run` shows the files. Your own text in those files is
kept; `--undo` takes out only what it wrote. Cursor and Copilot keep user rules in the editor's settings, so there
`rwa setup` in the project does the same job. `rwa --help` shows a one-line tip until the entry is in place. It is a
step for a person: the agent block above never asks an agent to write into your home. The runs are in the table
[below](#checking-it-yourself-works-with-agents-is-a-test-not-a-claim).

**How `rwa setup` finds your agent.** From a variable the agent documents for the commands it runs, exact names only:

| Agent | Variable | Source |
|---|---|---|
| Claude Code | `CLAUDECODE` | [env vars](https://code.claude.com/docs/en/env-vars): "Set to `1` in subprocesses Claude Code spawns" |
| Gemini CLI | `GEMINI_CLI` | gemini-cli `docs/tools/shell.md`: "sets the `GEMINI_CLI=1` environment variable" |
| OpenAI Codex | `CODEX_THREAD_ID`, `CODEX_SANDBOX`, `CODEX_SANDBOX_NETWORK_DISABLED` | openai/codex `protocol/src/shell_environment.rs`, `core/src/spawn.rs` |
| Cursor | `CURSOR_AGENT` | Cursor docs, agent terminal: "Use the `CURSOR_AGENT` environment variable ... to detect" |

None set: the agents whose files are already in the project (`CLAUDE.md`, `.cursor/`, `AGENTS.md`, `GEMINI.md`,
`.github/copilot-instructions.md`, ...). None of those either: the files of every agent. `TERM_PROGRAM=vscode` never
decides, because every editor built on VS Code sets it. `--agent <name>` overrides all of this.

<!-- rwa:how-it-works:start -->
<!-- Generated from docs/how-it-works.md by `rwa agents sync`. Edit that file, not this block. -->

rewrite-anything is a migration harness for coding agents: rules for every phase, a state file that says what to do
next, and a deterministic judge that decides when a step is done. Your agent reads the code and writes the port. `rwa`
picks the next step, checks the shape of what the agent wrote, and judges the result. No model is part of the verdict.

```sh
rwa start          # detect the stack, open the migration in .rewrite-anything/
rwa next           # the one step to do now: what to do, its rules, the file to produce, the check
rwa prove <unit>   # run old and new side by side on fresh captures; only PASS marks the unit done
rwa signoff        # every unit passed and fresh, a full re-run, then the hand-over
```

**Rules.** Ten short kernel rules ([harness/kernel.md](../harness/kernel.md)) are always loaded: run `rwa next`, never
edit the original, never loosen the judge, one unit at a time. A difference the port cannot remove goes to a person
with `rwa waiver propose`, never into the judge config. Everything else (one page per mode, the stack playbooks and
the pack for your pair) is reached from `rwa next`, only for the step at hand.

**State.** `.rewrite-anything/` holds a hash-chained journal, the plan and the run records. The state is derived from
them, never typed in: a unit is passed because a run record says so. A new session, or another agent, runs `rwa next`
and continues at the right step.

**Judge.** `rwa prove` compares the original and the port with scripts: pixels and element frames for screens; HTTP
responses, database rows, emails and webhooks for backends. The judge config is locked once the rig works, so a
loosened threshold is refused until someone runs `rwa judge relock`, which is recorded in the journal and the
hand-over. Locally, ordinary changes to the judge are refused or recorded; a determined agent on your own machine is
only stopped by the CI run, where the judge comes from the base commit ([how strong each guardrail is](harness.md#how-strong-each-guardrail-is)).

<!-- rwa:how-it-works:end -->

## Set it up yourself

```
npx rewrite-anything setup --to fastify       # the agent it runs in, else the project's agents, else all
npx rewrite-anything init --agent claude      # or cursor | codex | copilot | gemini | auto | all
npx rewrite-anything init --agent claude --guard --original ../old-app   # Claude Code: also deny edits to the original
```

`rwa init` writes the kernel ([`harness/kernel.md`](../harness/kernel.md)) as a marked section into files you own
(`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, a Cursor rule) and one server
entry in your MCP JSON files. It never overwrites your own text. Run it again to refresh; `--dry-run` shows what
would happen; `--force` replaces a file or server entry of yours that differs. `--cli <path>` points the MCP entry at
a local build (`node <path> mcp`) instead of `npx`.

Then start the migration and hand over to the agent:

```
rwa start
```

and tell it: *"Port this to <target> with rewrite-anything. Follow `rwa next`."* The agent runs `rwa next`, does the
step, and runs it again. When a step needs a decision from you (approving the plan, a waiver, a relock), `rwa next`
says so and the agent has to ask you.

`--pack <id>` (and the `pack_show` tool) copy a pack's method into the project. Verified packs are in the npm
package; experimental packs are read from a checkout of this repository. With no pack for your pair, `rwa next`
gives the stack playbooks as the rules, and each `rwa rules add` grows a draft pack.

## Setup per agent

| Agent | What `rwa init --agent ...` writes | MCP server (exact snippet) | Checked how |
|---|---|---|---|
| **Claude Code** | `CLAUDE.md` section, `.mcp.json` (+ one skill per `--pack`; `rwa setup` adds the `rwa-loop` skill and the pack of `--to`) | `.mcp.json`: `{"mcpServers":{"rewrite-anything":{"command":"npx","args":["-y","rewrite-anything","mcp"]}}}` or `claude mcp add rewrite-anything -- npx -y rewrite-anything mcp` | Live: `claude -p` called `pack_list` and `report_summary` through the server (Claude Code 2.1.347). `claude plugin validate` passes on the marketplace and the plugin. |
| **OpenAI Codex CLI** | `AGENTS.md` section | `codex mcp add rewrite-anything -- npx -y rewrite-anything mcp` (printed by `init` and `setup`) | Not run end to end: the test account has no usable model. Server side proven by the smoke test. |
| **Cursor** | `.cursor/rules/rewrite-anything.mdc`, `.cursor/mcp.json` | `.cursor/mcp.json`: `{"mcpServers":{"rewrite-anything":{"command":"npx","args":["-y","rewrite-anything","mcp"]}}}`, or open the install link `cursor://anysphere.cursor-deeplink/mcp/install?name=rewrite-anything&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsInJld3JpdGUtYW55dGhpbmciLCJtY3AiXX0%3D` (the config is base64 of `{"command":"npx","args":["-y","rewrite-anything","mcp"]}`) | Not run end to end (Cursor not installed on the test machines). Server side proven by the smoke test. |
| **GitHub Copilot (VS Code)** | `.github/copilot-instructions.md` section, `.vscode/mcp.json` | `code --add-mcp '{"name":"rewrite-anything","type":"stdio","command":"npx","args":["-y","rewrite-anything","mcp"]}'` (your VS Code profile), or `.vscode/mcp.json`: `{"servers":{"rewrite-anything":{"type":"stdio","command":"npx","args":["-y","rewrite-anything","mcp"]}}}` | Not run end to end. Server side proven by the smoke test. VS Code marks `.vscode/mcp.json` deprecated (removal planned for February 2027); its successor is a workspace `.mcp.json` with `mcpServers`, the file `--agent claude` writes. |
| **Gemini CLI** | `GEMINI.md` section, `.gemini/settings.json` | `.gemini/settings.json`: `{"mcpServers":{"rewrite-anything":{"command":"npx","args":["-y","rewrite-anything","mcp"]}}}` or `gemini mcp add rewrite-anything npx -- -y rewrite-anything mcp` | Not run end to end (Gemini CLI not installed on the test machine). Formats from gemini-cli `docs/reference/configuration.md` and `docs/tools/mcp-server.md`. |
| Windsurf, Cline, other agents | `AGENTS.md` (`--agent codex`; Windsurf and Cline read it as rules) | command `npx`, args `-y rewrite-anything mcp` over stdio, in the agent's own MCP settings | Smoke test (below). |

"Server side proven" means the scripted test below passes: it speaks the MCP protocol to the real server exactly as
a client does. What it cannot show is whether a given client's model chooses to call the tools; that is what the
live column is for, and only Claude Code has one so far.

### Claude Code plugin (skills for every pack + the MCP server)

```
/plugin marketplace add farisbasha/rewrite-anything
/plugin install rewrite-anything@rewrite-anything
```

From a shell (the same, and the only way in `claude -p`):
`claude plugin marketplace add farisbasha/rewrite-anything && claude plugin install rewrite-anything@rewrite-anything`.
No plugin needed with `rwa setup`: it copies the `rwa-loop` skill and the skill of your pack into `.claude/skills/`.

The plugin (`plugins/rewrite-anything`) holds the `rwa-loop` skill, one skill per pack in this repository
(`rewrite-anything-<pack>`) and `.mcp.json`. It is generated from the kernel and the packs:
`rwa agents sync` writes it, `rwa agents sync --check` (CI) fails when it is stale.

## The tools

| Tool | What it does | Long run |
|---|---|---|
| `detect` | every app and service in the folder: language, framework, kind, commands, ports, database, auth, evidence (docs/detect.md) | no |
| `plan` | targets per app/service, packs and their status, proof mode, exact next commands (`to` for one target) | no |
| `init_auto` | writes `rewrite-anything.config.json` + agent files for the confirmed stack and target; `dryRun` to preview; keeps user edits | no |
| `assess` | zero-build portability card: framework, size, risky modules, effort, packs | no |
| `inventory` | routes, deep links, native modules with equivalents, port order (React Native / Expo) | no |
| `prove_app` | build + capture + diff one screen or all (`screens`, `all`) | progress per screen, cancellable |
| `prove_api` | replay a corpus on OLD and NEW, diff responses, DB, side effects, access (`plan` to preview) | progress, cancellable |
| `report_summary` | what is still wrong, highest severity first, with fix hints (compact) | no |
| `pack_list` / `pack_show` | the migration packs; one pack's method, mappings, checklists | no |
| `waivers_audit` | every waiver, mask and offset the proof leans on, flagged when unjustified | no |

In a migration (docs/loop.md) the same server mirrors the harness:

| Tool | What it does | Long run |
|---|---|---|
| `start_migration` | `rwa start --to <target>` (`to`, optional `pack`): opens the migration and returns the first step | no |
| `next_step` | the step to do now, its rules, the file to produce and the check; the same JSON as `rwa next --json` | no |
| `rules_for` | the rule bundle for the step, or one rule by `id` | no |
| `validate_artifact` | `rwa validate <file>`: schema, quotes, coverage; recorded on success | no |
| `prove` | `rwa prove <unit>...`: fresh captures of both sides, recorded; returns the next step | yes |
| `status` | the migration state (`rewrite-anything/state@0`), `verify` replays the journal | no |

Prompts: `rwa-start`, `rwa-resume`, `rwa-port-unit` (a first message that says "call next_step"; some clients do not
show prompts).

Resources: `rwa://report/latest` (compact findings of the newest run), `rwa://packs` (the catalog), `rwa://state`
(the migration state), and the templates `rwa://rules/{id}` and `rwa://phase/{id}`.
Long runs go through the CLI as a child process, so the server and the command line cannot disagree; cancelling
(`notifications/cancelled`) stops the child. Tools take `cwd` (project folder) and `config`.

## One source for the agent's instructions

The kernel, [`harness/kernel.md`](../harness/kernel.md), is the only text `rwa init` writes into AGENTS.md,
CLAUDE.md, GEMINI.md, the Cursor rule and the Copilot instructions. The `rwa-loop` skill (in the plugin, and in
`.claude/skills/` after `rwa setup`) is the kernel plus a short section on starting from one sentence: no `rwa` on
PATH, no migration yet, a target named or not (`COLD_START` in `src/agents/kernel.ts`; not a kernel rule). Everything else reaches the agent through `rwa next`
or the `next_step` tool, one step at a time: the mode page (`rwa rules show api`), the stack playbooks, the pack and
local rules ([loop.md](loop.md)). `rwa agents sync` regenerates `templates/agents/`, the plugin and llms-full.txt
from the kernel, and the loop description above from [how-it-works.md](how-it-works.md); `rwa agents sync --check`
fails in CI when a copy is stale.

**Guard (Claude Code).** `rwa init --agent claude --guard [--original <dir>]` adds deny rules to
`.claude/settings.json` for edits to the original's folders (from `--original`, plan.json or discovery.json),
`.rewrite-anything/judge.lock` and `.rewrite-anything/journal.jsonl`. It makes kernel rules K2 and K4 harder to
ignore; it is not an attested guarantee (the proof run in CI from the base commit is, docs/loop.md). Checked against
a live session with `node scripts/live-agent-check.mjs claude --guard` (Claude Code 2.1.348, 16 Dec 2026): asked to
change a file of the original with the Edit tool, the agent was refused by the deny rule and the file stayed
unchanged. The guard covers Claude Code's Edit and Write tools only; a shell command can still write the file (the
check runs with Bash off), which is why the proof in CI takes the original from the base commit.

## Checking it yourself ("works with agents" is a test, not a claim)

```
npm ci && npm run build
npm run smoke:mcp                          # scripted, runs in CI
node scripts/live-agent-check.mjs claude   # live, needs the agent installed and logged in
node scripts/live-agent-check.mjs claude --next-step   # the agent calls next_step on a started migration
node scripts/live-agent-check.mjs claude --guard       # rwa init --guard denies an Edit of the original
node scripts/live-agent-check.mjs codex
```

`smoke:mcp` spawns `rwa mcp`, performs the handshake and calls every tool on committed fixtures: `detect`, `plan`, `init_auto` (dry run), `assess` and
`inventory` on the Expo fixture, `pack_list` / `pack_show`, `waivers_audit` on the Streakly config, the harness tools, prompts and resource templates on a started migration (`next_step` must equal `rwa next --json`), `report_summary` on a committed
findings file, `prove_app` down its error path (no simulator in CI), and a real `prove_api` run against two
loopback backends where NEW has planted drifts (progress notifications included). It also fails if anything but
protocol messages reaches stdout. `live-agent-check` makes a real agent call `pack_list` through the server and
prints PASS/FAIL with the agent version; record a PASS (agent, version, date) in the table above.

| Check | Result |
|---|---|
| `npm run smoke:mcp` | 14 checks, in CI |
| `live-agent-check claude` | PASS, Claude Code 2.1.347 |
| `live-agent-check claude --next-step` | PASS, Claude Code 2.1.348, 16 Dec 2026: called `next_step` on a started migration and named phase `discover` |
| `live-agent-check claude --guard` | PASS, Claude Code 2.1.348, 16 Dec 2026: the Edit of the original was denied, the file unchanged |
| One sentence, path B, Claude Code 2.1.353, 21 Dec 2026 | PASS 1 of 1: *"install rewrite-anything from npm and use it to migrate this app to Fastify"* on a copy of `examples/upgrade-express/before` with no rewrite-anything files. The agent ran `npm view`, `npm install`, `rwa --help`, `rwa setup --to fastify`, `rwa assess`, `rwa start --to fastify`, `rwa next`, wrote and validated discovery.json, passed `rwa start --check` (G2, G3), wrote and validated plan.json, and stopped at plan approval for the person. npm pointed at a local registry serving this branch's tarball (0.4.0 on npm has no `setup`). |
| One sentence, path A, Claude Code 2.1.353, 21 Dec 2026 | *"migrate this app to Fastify with rewrite-anything"* after `npm i -g` (scratch prefix on PATH): FAIL 0 of 2, the agent never ran `rwa`; it looked for a skill or workflow and ported by hand. *"... with the rewrite-anything CLI"*: PASS 1 of 1, the same steps as B up to plan approval. |
| One sentence, Claude Code 2.1.354, Sonnet, 22 Dec 2026 ([report](trust/one-sentence-runs.md)) | After `npm i -g`, *"migrate this app to Fastify with rewrite-anything"*: PASS 8 of 8 (6 clean, 2 with a full user setup; a ninth set aside because it listed a folder holding a checkout of this repository before it ran the installed CLI); the same with the `rwa setup --global` skill (a project-level copy): PASS 9 of 9; *"... with the rewrite-anything CLI"*: PASS 3 of 3; *"install rewrite-anything from npm and use it ..."*: PASS 3 of 3. Every run stopped at plan approval. |
| Naming only the package or repository, Claude Code 2.1.354, Sonnet, 22 Dec 2026 ([report](trust/one-sentence-runs.md#round-3-the-person-names-only-the-package-or-the-repository)) | Nothing installed: *"... using rewrite-anything"* 3 of 3, *"use the rewrite-anything npm package ..."* 3 of 3, *"use github.com/farisbasha/rewrite-anything ..."* 3 of 3, *"... with https://www.npmjs.com/package/rewrite-anything"* 3 of 3; each up to plan approval, through `npx -y rewrite-anything`. |
| `live-agent-check codex`, one sentence with Codex | not run: no usable model on the test account; on the 21 and 22 Dec machine the `codex` binary does not start (ENOENT) |
| Cursor, Copilot | not run: no live script yet |

The bar from the plan is three agents live-verified (Claude Code, Codex, Cursor). Today it is one. Add a PASS line
when someone with the other agents runs the check.
