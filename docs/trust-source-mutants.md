# Source mutants: plant a mistake in the port's code, run the proof

The [self-test](trust.md) edits screenshots. It cannot say whether the proof of a real port notices a real porting mistake.
`rwa trust mutate <pack>` does: it plants one realistic mistake at a time **in the port's source**, in a throw-away copy,
runs the pack's own proof on that copy and records whether the proof stopped reporting a match.

The committed results are in [docs/trust/source-mutants.md](trust/source-mutants.md) (one table per pack, with the
reason for every miss) and `docs/trust/source-mutants-<pack>.json`.

```sh
rwa trust mutate express-to-hono --dry-run          # list the mutants (no Docker, no Chrome, instant)
rwa trust mutate express-to-hono --limit 6          # run the first 6, one of every class first
rwa trust mutate express-to-hono --out docs/trust   # all of them; rewrites the JSON and the Markdown
rwa trust check                                     # what CI runs: every miss explained, Markdown generated
```

## What runs

| Pack mode | The mistake is planted in | The proof that judges it |
|---|---|---|
| API (`mode: api`) | `examples/api-*/port/` (JavaScript or TypeScript) | `rwa prove api` with the proof folder's own config, rig and corpus, on Docker |
| Web (`driver: web`) | `packs/<pack>/examples/*/<port>` (TSX, CSS) | the web proof's `capture.sh` and `compare.sh`: structure and strict pixel replica, noise budget from the original |

Steps for one pack: build the original and the clean port; run the proof on the clean port first (**it must pass**, with the
same arguments as every mutant, or nothing is reported); then for each mutant copy the port, plant the change, rebuild,
replay and judge. The original stays up between mutants of an API pack; only the port image is rebuilt.

## The classes

API ports: wrong status code, missing field, null versus missing, off-by-one pagination, date format, missing
authentication check, wrong error body, dropped header, number as string, sort order.
Web ports: wrong spacing value, wrong font weight, swapped neighbouring items, missing accessibility label, wrong
colour value, truncated text.

Each class has one or more **rules**: a regular expression over the port's source and a replacement
([rules-api.ts](../src/modes/trust/mutate/rules-api.ts), [rules-web.ts](../src/modes/trust/mutate/rules-web.ts)). Every
match is a candidate site. For each class a hash of the pack id, the rule and an ordinal picks 3 sites (4 for web), from
different rules and files where it can. Nothing is chosen by hand or by chance: the same source gives the same mutants, so a
report can be re-checked by anyone and CI can detect that the port changed under it.

## Comments and known equivalents

A rule never plants its mistake inside a comment: `findSites` skips every match whose first non-space character is in
one ([comments.ts](../src/modes/trust/mutate/comments.ts): `//` and `/* */` in JavaScript, TypeScript and JSX, `/* */`
in CSS, `#` in Python, Ruby, YAML and shell; string literals are read as strings, so `"/api/*"` is not a comment). No rule targets Python today; its docstrings
are not tracked. A changed comment changes no behaviour, so it would only measure nothing.

Sites whose change cannot be seen from outside are listed, each with a one-line reason, in
[equivalents.ts](../src/modes/trust/mutate/equivalents.ts):

| Entry | Rule | Why it is equivalent |
|---|---|---|
| `express-html-before-send-string` | `content-type-call` | Express's `res.send(string)` sets `text/html; charset=utf-8` by itself when no type is set, so dropping that same `.type()` on a `res` chain that sends a string literal or an `as string` value changes nothing
(the receiver is recognised by its name; Fastify defaults to `text/plain`, so its `reply.type()` is still planted) |
| `swap-exclusive-audience` | `swap-adjacent-objects` | two list entries with different `display` audiences (`anonym`, `authorized`; not `all`) are never shown together, so their order is never visible |

A sort key after a timestamp is **not** skipped by name: timestamps tie when two rows are written in the same second. The knex sort-order
rules plant the first key in both directions (`order-knex`: `'desc'` to `'asc'`; `order-knex-ascending`: `'asc'` or no
direction to `'desc'`) and a later key (`order-knex-later-key`) as separate rules. When a pack's later-key flip cannot be seen
(the key before it is unique per row in that pack), the pack's notes file says so with its evidence (class `equivalent`).
The `sort-order` class plants 4 sites instead of 3 so the sorted-list rule stays in the plan.

Add an entry only with evidence that both programs behave the same, plus a test in
[test/trust/source-mutants-equivalents.test.ts](../test/trust/source-mutants-equivalents.test.ts). Changing what is
skipped changes the plan, so the committed reports of the affected packs are re-run.

## How to read a result

| Result | Meaning |
|---|---|
| caught | the proof stopped reporting a match. The report lists what fired (`response:status`, `db:row-missing`, `structure`, `replica-strict`) and the first failing items |
| missed | the proof still reports a match. Every miss carries a class and a reason (below) |
| stillborn | the mutant does not build or the port does not start. Not counted either way (a proof that cannot run a port also fails it, but that is not what is measured here) |

Miss classes: `corpus-gap` (nothing the proof sends reaches the changed code), `comparator-gap` (the proof reaches it but
does not compare what changed), `equivalent` (the change cannot be seen from outside), `not-rendered` (web: no captured
state shows the change; decided automatically by comparing the mutant's screenshots with the clean port's).
The reasons are in [docs/trust/source-mutants-notes.json](trust/source-mutants-notes.json) and are checked by hand against
the proof's behaviour; CI fails when a missed mutant has no reason.

What this does **not** say: a catch rate is about these classes in these ports with these corpora. A mistake class that is
not in the catalogue is not measured. No tolerance or threshold is ever changed to catch more; a miss is reported and a
follow-up issue proposes a probe.

## Scaled-down check in CI

- `npm test` runs [test/trust/source-mutants.test.ts](../test/trust/source-mutants.test.ts): every operator has rules, at
  least 15 mutants are planned for each of the four packs, planting is reversible, the port folders are never written, and
  the committed reports still match the port source (same mutants) with every miss explained.
- The workflow `.github/workflows/source-mutants.yml` runs `rwa trust mutate express-to-hono --limit 6 --compare
  docs/trust/source-mutants-express-to-hono.json` on a hosted runner: the first mutant of each class must have the outcome
  recorded in the committed report.

## Add a mistake class or a rule

1. A new rule for an existing class: add an object to `API_RULES` or `WEB_RULES` (`id`, `operator`, a `files` pattern, a
   global `pattern`, and `replace` returning the text for the whole match, or `null` to skip). It must produce valid code at
   most sites; a mutant that does not build is simply stillborn.
2. A new class: add an `Operator` (`id`, the `mistake` in plain words, and the `probe` you would add to the proof when it is
   missed) and at least one rule. `npm test` checks both.
3. Run `rwa trust mutate <pack> --dry-run` and look at the sites. Then run the pack and commit the JSON:
   `rwa trust mutate <pack> --out docs/trust`, add a reason for each miss to `source-mutants-notes.json`
   (`{ "<pack>": { "<mutant id>": { "file": "...", "class": "...", "text": "..." } } }`), then `rwa trust render`.
4. A new pack type (iOS, Android, Flutter) needs a runner: implement `ProofRunner`
   ([runner.ts](../src/modes/trust/mutate/runner.ts)): `prepare`, `judge(dir)` and `teardown`.

## Running it

API packs need Docker and Node 20 or newer; web packs need Node 22, pnpm and Chrome (`CHROME_BIN`). On a shared machine set
`RWA_HEAVY` to a wrapper that takes the command as its one argument and waits for a free slot (the project's proof box uses
`~/rwa-locks/heavy`); every heavy step (image build, proof, capture) then runs under it and a long run never holds a slot
between steps. `--work <dir>` keeps the work folder and `--resume` continues an interrupted run. The proof arguments can be
reduced with `--prove-args="..."` (for example `--prove-args="--no-probes --noise-runs 0"` for a pack whose full proof takes an hour); they are
recorded in the report and apply to the baseline and every mutant alike.
