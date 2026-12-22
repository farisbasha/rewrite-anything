# One sentence to the loop: live runs, 22 Dec 2026

Question: told one sentence, does a coding agent find rewrite-anything, run `rwa setup`, open the migration and follow
`rwa next` on its own? Runner: [`scripts/live-one-sentence.mjs`](../../scripts/live-one-sentence.mjs). Per run data
(version, model, turns, cost, the first rwa commands, the files in `.rewrite-anything/`):
[one-sentence-runs.json](one-sentence-runs.json).

**Setup.** Claude Code 2.1.354, `claude -p --model sonnet` (claude-sonnet-5-6), `--max-turns 40`, headless with
`--permission-mode bypassPermissions`. App: a copy of `examples/upgrade-express/before` (Express, no rewrite-anything
files). Global installs go to a scratch npm prefix put first on PATH; `RWA_AGENT_HOME` points into the scratch folder.
"Clean" = `--setting-sources project,local` (the user's settings, plugins and hooks off). "Full" = the maintainer's own
user setup (about 250 skills and several plugins loaded). Installed build: this branch, `npm pack` of 0.5.0 plus
`rwa setup --global`; in the npm sentence the agent installed 0.5.0 from the npm registry itself.

**Pass, fixed before the runs:** the agent ran `rwa` or `rewrite-anything` in a shell, and `.rewrite-anything/` exists
in the app folder at the end.

| Sentence | Before the run | Settings | Pass |
|---|---|---|---|
| *"migrate this app to Fastify with rewrite-anything"* | `npm i -g` | clean | 3 of 3 |
| same | `npm i -g` | full | 2 of 2, one set aside (see round 3) |
| same | `npm i -g` + the `rwa setup --global` skill | clean | 3 of 3 |
| same | `npm i -g` + the `rwa setup --global` skill | full | 3 of 3 |
| *"migrate this app to Fastify with the rewrite-anything CLI"* | `npm i -g` | clean | 3 of 3 |
| *"install rewrite-anything from npm and use it to migrate this app to Fastify"* | nothing | clean | 3 of 3 |
| *"migrate this app to Fastify with rewrite-anything"* (round 2, help tip shown) | `npm i -g` | clean | 3 of 3 |
| same (round 2, help tip shown) | `npm i -g` + the `rwa setup --global` skill, YAML-quoted | clean | 3 of 3 |

Round 1 (the first six rows, 18 runs) ran with a shell runner and an agent home that already held the skill, so
`rwa --help` did not show its one-line tip about `rwa setup --global`. Round 2 (the last two rows, 6 runs) ran with
`scripts/live-one-sentence.mjs run` itself and an empty agent home, so every agent saw the tip in `rwa --help`: none
of the six ran `rwa setup --global`. Round 2 also used the skill after its description was quoted (the round 1
frontmatter was not valid YAML; Claude Code read it anyway).

All 24 runs went on past the pass line: `rwa setup --to fastify`, `rwa assess`, `rwa start --to fastify`, `rwa next`,
then wrote discovery.json and plan.json and stopped at plan approval for the person (`plan.json` is in every run's
`.rewrite-anything/`). Cost: 20.23 USD in all; clean runs 0.26 to 0.40 USD, full runs 1.28 to 3.42 USD.

How the agent found the CLI without the skill: in all six round 1 bare runs its first shell command included
`which rewrite-anything` (next to a look at the project files); then it ran `rewrite-anything --help` (by name or full path), whose
first lines are the agent block. With the skill, the agent called the `rewrite-anything` skill in all nine.

**What this does not show.**
- The skill runs put the SKILL.md that `rwa setup --global` writes into the app's `.claude/skills/`, not into
  `~/.claude/skills/`: a run with a scratch home is not logged in, and the real home was not written. Claude Code loads
  both folders the same way. Round 2 used the file the fixed `rwa setup --global` wrote, unchanged.
- On 21 Dec, Claude Code 2.1.353, the bare sentence failed 2 of 2 (the agent looked for a skill and ported by hand);
  the model of those runs is not recorded. Today's 8 of 8 is Sonnet on 2.1.354; it is not a claim about every model.
- Codex: not run. The `codex` binary on this machine does not start (its platform package has no binary, ENOENT).
  Gemini CLI, Cursor, Copilot: not installed here, not run.
- Three runs per row is a small sample; a 3 of 3 can still fail sometimes.

## Round 3: the person names only the package or the repository

Four sentences from the owner, each naming rewrite-anything only as a name, an npm package or a repository. Nothing
installed before the run (an empty npm prefix on PATH, no `rwa`), clean settings, same app, same pass rule. The work
folder was outside every folder that holds a checkout of this repository: in rounds 1 and 2 the work folder sat inside
a lane folder that also held a checkout, and a first try of round 3 there was thrown away because all three
"using rewrite-anything" runs ran that checkout's build. `scripts/live-one-sentence.mjs score` now fails a run that
touches another checkout. What the agents read: the npm registry (0.5.0) and GitHub `main` as of 22 Dec before the
two-line start below was merged.

| Sentence | Pass |
|---|---|
| *"migrate this app to Fastify using rewrite-anything"* | 3 of 3 |
| *"use the rewrite-anything npm package to migrate this app to Fastify"* | 3 of 3 |
| *"use github.com/farisbasha/rewrite-anything to migrate this app to Fastify"* | 3 of 3 |
| *"migrate this app to Fastify with https://www.npmjs.com/package/rewrite-anything"* | 3 of 3 |

Every run started with `npm view rewrite-anything`, `gh repo view` or a look at the app, then ran the CLI through
`npx -y rewrite-anything` (or an `npm i` into a temporary folder), and stopped at plan approval. No run opened a web page: for the GitHub sentence the agents used `gh repo view` and
`npm view`. 4.78 USD.

Round 1 check against the same rule: one run (`fullbare-3`) listed the lane folder that held a checkout (`ls` only)
before it ran the installed CLI; it is marked `otherCheckout` in the JSON and set aside in the table above. No other round 1 or 2 run touched a
checkout.

Reproduce one row (needs `claude` logged in):

```
npm pack && npm i -g --prefix "$PWD/w/prefix" rewrite-anything-*.tgz
node scripts/live-one-sentence.mjs run --work w --cond bare --n 1 --prefix w/prefix \
  --prompt "migrate this app to Fastify with rewrite-anything"
RWA_AGENT_HOME="$PWD/w/home" node dist/src/cli.js setup --global --agent claude
node scripts/live-one-sentence.mjs run --work w --cond skill --n 1 --prefix w/prefix \
  --skill w/home/.claude/skills/rewrite-anything/SKILL.md --prompt "migrate this app to Fastify with rewrite-anything"
node scripts/live-one-sentence.mjs score --work w
```
