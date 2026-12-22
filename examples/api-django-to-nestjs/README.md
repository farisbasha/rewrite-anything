# Example: RealWorld (Conduit): Django to NestJS

A NestJS port of a Django backend, checked with `rwa prove api`. Pack: [packs/django-to-nestjs](../../packs/django-to-nestjs).

Hosted run [50984834511](https://github.com/farisbasha/rewrite-anything/actions/runs/50984834511) ("API proof
(hosted)", GitHub-hosted ubuntu runner, judge and port commit 2912602b, after a rebase on `main`):

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| [c4ffein/realworld-django-ninja](https://github.com/c4ffein/realworld-django-ninja) at 33b88f12 with the side-effect patch: Django 5.2.1, django-ninja 1.4.1, Python 3.12, PostgreSQL 17 | NestJS 11.2.14 (`@nestjs/platform-express`, Express 5.2.1), node-postgres 8.23.1, Node 22.24.0, PostgreSQL 17 | 470 of 470 | 0 / 0 / 0 | 0 of 417 requests differ between two runs of the original |

Report: [results/proof-report.v0.json](results/proof-report.v0.json), board: [results/report.html](results/report.html),
findings for agents: [results/findings.json](results/findings.json).

## What is compared

The RealWorld corpus and probes of `examples/api-django-to-go`, imported unchanged in substance: 166 requests (the
RealWorld conformance collection read from its pinned commit and the 9 `fx-*` side-effect requests), 251 generated
probes (unknown paths, other methods, missing and garbage tokens, bodies with missing, wrong-typed or extra fields,
other content types, negative and huge `limit` and `offset`), six database tables through one SQL per table per side
with the named checks `sessions` and `users_without_session`, 46 access-matrix rows, and the mail and webhook sinks
(31 side effects captured on each side). Headers: every header a client acts on.

## How the port was made

A separate agent wrote the port from the original's source and its dependencies' published sources only, without this
repository or any judge output (see [PREREG.md](../../packs/django-to-nestjs/proof/PREREG.md)). Kept: Django's tables
and migrations' DDL, the views' logic, the fixture's side effects. Rewritten: the HTTP layer as NestJS controllers,
Django's `MIDDLEWARE` as Nest middleware, its resolver and CSRF check as guards, its error pages in an exception filter,
and an Express adapter whose `reply` writes the view's answer as is. The first port routed every request itself and
used NestJS only to boot; it passed (run 50850566639) but was restructured before anything else, see
[PORT-LOG.md](../../packs/django-to-nestjs/proof/PORT-LOG.md). Planted defects: [DEFECTS.md](../../packs/django-to-nestjs/proof/DEFECTS.md).

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-django-to-nestjs out     # report, findings, board, logs in ./out
node scripts/api-proof/mutants.mjs examples/api-django-to-nestjs --rwa-args "--noise-runs 0"   # the planted defects
```

Fast loop while fixing: add `--no-probes --noise-runs 0`. Containers, network and images are named `rwa-dn-*`
and the host ports are 18361 (original) and 18362 (port).

## Limits and licences

No waiver: the config has none and the report lists none. What the corpus cannot see is listed under
"Not covered" in [the pack's proof README](../../packs/django-to-nestjs/proof/README.md).
Licences: the original is MIT; the port is MIT and keeps the original's notice in `port/LICENSE-original`.
