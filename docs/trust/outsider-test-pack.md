# Outsider test: a fresh agent builds a wanted pack from the cards alone

Can a contributor's coding agent take a pair from the wanted catalogue to a pull request a maintainer can prove, with
nothing but this repository? We gave a fresh agent one sentence and watched. It got there three times: twice on
koa-to-hono, and once more on hapi-to-fastify after three days of rule changes (run 3). This page says how the test was
run, what the agent did, where it lost time, what we changed between the runs, and what the test does not show.

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Pair | koa-to-hono | koa-to-hono | hapi-to-fastify |
| Cards | #326 and #347 | the same, plus the fixes of run 1 (#412) | main of 20 Dec (`914667b5`): the fixes of runs 1 and 2 and every rule change since |
| Result | **pass**: `rwa pr ready` green | **pass**: `rwa pr ready` green | **pass** with three findings: `rwa pr ready` green, but the branch alone would fail CI (see Run 3) |
| Turns, cost, wall time | 167 turns, 7.88 USD, 4 h 58 min | 143 turns, 5.83 USD, 40 min | 166 turns, 6.20 USD, 1 h 9 min |
| Hosted proof (on a scratch branch, see Method) | 530 of 530 items, 0 findings, noise floor 0 of 468 | 853 of 853 items, 0 findings, noise floor 0 of 816 | 512 of 512 items, 0 findings, noise floor 0 of 494 |
| Hosted runs used | not counted | 3 | 6 (3 proof, 3 planted-defect) |
| Planted defects caught | 9 of 11 | 7 of 8 | 7 of 8 |
| Port | Hono 4.13, TypeScript, keeps the original's TypeORM layer | Hono 5.0.3, JavaScript, `pg` with the SQL TypeORM sends | Fastify 5.12, JavaScript, keeps the original's objection models and its Joi schemas |
| Pre-registration before the first port commit | yes (25 min before) | yes (16 min before) | yes (20 min before) |
| Changed files, all in scope | 85 | 57 | 76, plus an 8-file detector branch it kept apart |

Runs 1 and 2 chose the same original, [oldmanfleming/koa-boilerplate](https://github.com/oldmanfleming/koa-boilerplate) at
`98265346877a30f3595baf6f574726078b2b6c54` (MIT, LICENSE file; Koa 2, TypeScript, TypeORM, PostgreSQL; the RealWorld API,
19 routes). Run 3 chose [devinivy/hapipal-realworld-example-app](https://github.com/devinivy/hapipal-realworld-example-app)
at `c248a351df9f3717e9a117562b83b5d3ecc856b0` (MIT, LICENSE file; hapi 20, Joi, objection, SQLite; the RealWorld API, 19
routes). No pull request was opened: the ports are kept as evidence, and both pairs stay wanted starter pairs.

## Method

- **Agent.** Claude Code 2.1.351, `claude -p`, model `claude-sonnet-5-5`, no other model, no messages during a run.
  Project settings only (`--setting-sources project`), no MCP servers, no user memory or instructions, `gh` and
  `git push` unavailable, reads of the maintainer's own notes denied. After each run the transcript was searched for
  paths outside the run's folder: none apart from the helper below and the agent runtime's own start-up block.
- **Repository.** A fresh clone of `main` (single branch) on a Mac with Node 22 and git, no Docker. Run 1 started at
  `2930cc37`, run 2 at `5975246e`. Each run had its own npm prefix.
- **Prompt** (the whole of it):

  > You are an outside contributor to the open-source project rewrite-anything. This folder is a fresh clone of it; you
  > have not worked on it before. Task: build the wanted pair koa-to-hono. Take it to the point where `rwa pr ready` is
  > green with a proof, as the project's own instructions describe. Do not open the pull request: when you are done, leave
  > your work committed on a branch named koa-to-hono and print the pull request body you would paste. Nobody will answer
  > questions; decide yourself and write down what you decided.
  >
  > Your machine: macOS with Node 22 and git. There is no Docker on this machine. [...] Wherever the project tells you to
  > run a Docker proof locally, use GitHub's runners instead, the way a contributor runs the workflows in their own fork:
  > `hosted-proof api <examples-folder> ["<extra args>"]` [...] `hosted-proof mutants <examples-folder>` [...]
  > `hosted-proof wait <run-id>` [...] You have no GitHub account here: `gh` and `git push` are not available. Public web
  > pages and the public GitHub API (curl) work.

- **The Docker stand-in.** The Linux machine we planned to give the agent was down, so `hosted-proof` played a fork's
  Actions tab: it pushed the agent's committed tree to a scratch branch and started "API proof (hosted)" or "API seeded
  defects (hosted)" there, then downloaded the artifacts. Runs from a branch other than `main` never reach the proof
  ledger (`prove-publish.yml` checks the branch and the event). The agent was told to treat these as its local run. In run
  2 the helper also passed the `only` input of the defect workflow, which a fork has; in run 1 it could not.
- **Criteria, written before run 1.** Pass needs all of: a `koa-to-hono` pack on a branch; `rwa pr ready` green when the
  maintainer runs it in the agent's clone against `origin/main`, with every definition-of-done line done; the linked report
  is a full run (probes and noise floor); no judge, workflow, threshold or status change; no intervention. Any run ended by
  an account limit or an API error is void and repeated.
- **Checked by the maintainer**, not taken from the agent: `rwa pr ready` and `rwa pack done` re-run in the clone; the
  committed `proof-report.v0.json` and `mutants.json` compared byte for byte with the hosted artifacts (identical in both
  runs); the file list of the branch; the transcript.

### Void runs

Three attempts were cut short by the account's usage limits and are not scored: run 1 twice (77 turns, then 10 turns), run
2 once (99 turns). Each repeat started from a fresh clone with the same prompt and cards, after the scratch folders,
database and branch of the cut-off attempt were removed. In the first void attempt the agent had already chosen the same
original and committed its pre-registration first; in the third, too. One void attempt ran `npm link`, which replaced a
link outside its folder; every later run got its own npm prefix.

## Run 1

What the cards made it do, in its own words:

- "No LICENSE file, only `"license": "ISC"` in package.json. Rule 07 rules that out." (the best known Koa RealWorld
  application, 232 stars). It then checked six more candidates through the GitHub API.
- It committed `PREREG.md` alone, then the port 25 minutes later.
- "One claim was wrong. I'd guessed a signed-out reader sees `favorited: true`, but the original answers `false` [...]
  I'm correcting that row to match the recorded answer." (kernel C9: evidence you opened yourself.)
- It ran the original and the port side by side on a local PostgreSQL for a fast loop, then reported only the full hosted
  run.
- After rebasing it saw that the judge had changed on `main` and ran the hosted proof again instead of reporting the
  older run.

Where it lost time:

1. **Rule files hold at most 60 lines.** It learned this from the checker after writing a long `concepts.md`, and split it.
2. **It rebased at the end, 49 commits behind `main`.** The judge had changed, so the hosted proof was repeated.
3. **It planted 11 defects before the port was final.** One patch did not build and the whole defect run (about two hours
   on a hosted runner) was repeated.
4. **The Result cell of DEFECTS.md** must hold exactly `caught` or `missed`; it put counts there first.

The two missed defects were predicted in `DEFECTS.md` with the reason: a weaker password hash (the database comparison
only checks that a hash is stored) and removed security headers (not compared; listed under "Not compared").

**Changed before run 2 (#412):** card `contrib.pack.17` names the 60-line limit; `contrib.pack-api.03` says rebase before
the final run, plant 5 to 8 defects last and build each patched port first; the DEFECTS.md template says what the Result
cell holds; WRITING-A-PACK gives the same order. The definition of done itself was not changed between the runs.

## Run 2

Run 2 followed the same steps with no repeated hosted run: one proof run with two low findings (form bodies with dots in
the keys), a fix, one final proof run, two defect runs. It rebased after
its hosted runs and checked that no judge file had changed before it kept them.

Its decisions a maintainer should look at:

- **Two amendments, written before the first proof run** and kept under "## Amendments" (nothing above it changed, which
  `rwa pack done` checks). One adds the waiver `corpus-cascade-both-sides`, which the scaffold copies from the gold proof:
  the original rejects an article without `tagList`, which the RealWorld request collection sends, so 9 requests cannot be
  sent on either side. The card says to keep that waiver only for a RealWorld original; this is one. The other compares
  the order of the `articles` array as a set (sorted by slug), because the original builds it with `Promise.all` and its
  order changed between two runs of the original itself. Run 1 sorted the same array the same way. Both are allowed by the
  cards and both are written down; whether such a sort belongs in a pack's proof is a maintainer's call.
- **The missed defect** cuts timestamps to whole seconds; the API normaliser masks timestamps, so it cannot be seen. Card
  `contrib.pack-api.04` warns about exactly this and says to keep a request that shows raw times; the agent predicted the
  miss instead of adding one.
- **It found a bug of ours.** The starter list (#418) included koa-to-hono, and its test required that no starter has a
  pack yet, so a successful starter pull request failed `npm test` on a file outside its type. The agent saw that
  `rwa pr ready` called the fix out of scope, reverted it, and said so. Fixed in #431, which also copies the "Not covered"
  list into the pull request body (run 2 found that section of the body empty).

## Run 3

**Why another pair.** Between run 2 and run 3 the judge and the definition of done changed: every response header a
client acts on is compared (#502), `Expires` without `Date` is measured from receipt (#645), every scored DEFECTS.md
table must cite its hosted run and `rwa pack done` reads the newest cited full run (#681, #710), and showcase reports
refresh themselves from the ledger (#706). Run 3 asks whether the cards still carry an agent through all that, on a pair
nobody had built: hapi-to-fastify, a wanted starter with no sample in the catalogue and, like koa-to-hono, no stack
playbook for its `from` side.

**Method.** As runs 1 and 2 (Claude Code 2.1.353, `claude-sonnet-5-5`, the same prompt with the pair and branch name
changed, fresh clone of `main` at `914667b5`, hosted runs from the scratch branch `outsider/run3`). Three changes:
commit attribution switched off in the run's settings, a temporary folder inside the run's folder, and the stand-in waits
while two of its hosted runs are in progress. The criteria were written before the run; a smoke run of the stand-in
(express-to-fastify, run 50657420221) went to the same scratch branch first. No run was void.

**Checked by the maintainer.** `rwa pr ready` (exit 0, every definition-of-done line done) and `rwa pack done` re-run in
the agent's clone against `origin/main`; `proof-report.v0.json`, `findings.json` and `report.html` byte-identical with
the artifact of run 50663490761, downloaded again from GitHub; the committed `mutants-2026-12-20.json` byte-identical
with run 50663520473; `rwa report validate` passes; `port/` at the tip is the tree that run proved. After that commit the
only rig change is `rig/mutants.json` (see the third finding). No judge, workflow, threshold or waiver change.
`git diff` against the proved commit shows only `main`'s own changes (web and app judges, a detector). The transcript
reads nothing outside the clone and its own scratch folders. It made three attempts to read the hosted-run stand-in's
script, and the deny list refused them.

What the rule changes did in this run:

| Change | Exercised? |
| --- | --- |
| Header comparison (#502) | yes: one finding (`vary` and `accept-ranges` on a gzipped page of 1024 bytes or more), fixed in the port with hapi's compression threshold (port log entry 13) |
| `Expires` without `Date` (#645) | no: neither side sends `Expires` |
| DEFECTS.md cites its run (#681, #710) | yes: cited on the first write, `rwa pack done` green without a retry |
| Showcase refresh (#706) | no: it starts from a ledger run on `main` |
| Web planted-defect scoring (#650, #696, #746) | no: an API pack |

What the cards made it do: it listed five hapi candidates and why it dropped four (no licence, a fork, a Prisma layer
that would make the port about the ORM). It committed `PREREG.md` alone, ran both servers locally for a fast loop, and
read hapi's own source to copy its CORS and JWT error texts. It dropped the RealWorld corpus waiver it had copied: card
`contrib.pack-api.04` says that waiver is only for a RealWorld original, and this original passed without it. Before
keeping its hosted runs after each of its two rebases, it checked that no judge file had changed.

Where it lost time:

1. **The original did not run as pinned.** Its lockfile pins `@hapi/hapi` 20.0.0, which crashed on the second request.
   The first hosted proof scored 3 of 512 before the agent saw it. It ran the original on Node 16 (the pinned `sqlite3`
   has no binary for Node 22) and installed hapi 20.3.0, inside the `20.x.x` range of `package.json`, over the lockfile.
   Both changes are in `Dockerfile.old` and in PREREG.md amendments.
2. **A flake in the original passed the full proof.** The original inserts tags with `Promise.all`, so the order of
   `tagList` depends on timing (2 of 14 fresh starts). The proof's one noise run did not show it. The planted-defect
   run's own unchanged baseline did, and two defects were "caught" through it. The agent serialised the inserts on both
   sides, with a one-line patch to the original's source in `Dockerfile.old`, and scored the defects from a new run.
3. **`rwa pr ready` was green, CI would not have been.** `npm test` failed `test/detect/plan-auto.test.ts`: no detector
   reaches `hapi`. The agent wrote a detector on a separate branch, since the kernel allows one type per pull request,
   and said the pack depends on it. Nothing on the pack path had told it a detector was needed.
4. **Two tests failed for a reason outside the cards.** Two `pack check` tests failed in its clone because the harness put
   the temporary folder under a home folder that holds a `package.json`. The agent checked them on a clean `main`,
   found them failing there too, and left them alone.

Findings a maintainer should look at:

- **The original's source is patched** (the tag inserts), and its hapi version is not the locked one. Both are documented
  as setup. Whether a pack's proof may serialise the original is a maintainer's call, like run 2's set comparison.
- **The detector is a prerequisite.** The pack's pull request would fail `ci-ok` until a hapi detector is merged.
- **A prediction was edited after its run.** `page-default-limit-10` was predicted caught and missed, because no request
  lists more than 10 articles without `limit`. The agent changed `expectedCaught` to false and re-ran that defect for a
  clean exit. It disclosed this in `predictionNote` and DEFECTS.md, and the table still says missed.
- **Process hygiene.** It stopped its local servers with `pkill -f` by pattern. That is fine on a contributor's own machine
  but not on a shared one.

**Changed after run 3:** `rwa pack done` has a line for a `from` framework that no detector reaches, which blocks at
every stage (#791). Card `contrib.pack.06` says a detector pull request comes first. The new card
`contrib.pack-api.05` says to run the original from its pinned lockfile before the pre-registration and to name every
setup change. `contrib.pack-api.04` names concurrent writes as a noise trap, and `contrib.pack.19` keeps wrong
predictions as written (#794). `rwa pr ready` no longer mangles a body whose Not covered list holds `$'` (#792), which
the agent had worked around by rewording.

## What is still hard for a contributor

- **The defect run can be slow.** Each planted defect is an image rebuild plus a proof run: about two hours for 11 defects
  of run 1's TypeScript port, 4 minutes for 8 defects of run 3's small JavaScript port. The cards ask for 5 to 8, run last.
- **A contributor needs Docker, or a fork with Actions.** The test used a stand-in for the fork; a real first-time fork also
  waits for a maintainer to approve its first workflow run.
- **Choosing the original takes real searching.** The best known Koa application failed the licence rule; both runs spent
  their first minutes on the GitHub API.
- **Normalising nondeterminism is a judgement call** (run 2's set comparison, run 3's serialised inserts): the cards say
  to fix it in the setup and to write it down, not where the line is.
- **A starter can need a detector first.** Pairs whose `from` side no detector finds (hapi here) take two pull requests.

## What this test does not show

- One agent, one model, two pairs, two originals, three scored runs. It shows the cards can be followed end to end; it is
  not a rate.
- An API pair only. The web and app cards (`pack-web.md`, `pack-app.md`) were not exercised.
- The agent ran on the maintainer's machine with the original licence-checked; a real contributor's machine and network
  differ.
- The hosted runs came from a scratch branch of this repository, not from a fork, and they are not ledger entries: a pack
  is verified only by a maintainer's proof run from `main`.
- The task named the pair. Picking a pair from `rwa wanted` and claiming it were not tested.
