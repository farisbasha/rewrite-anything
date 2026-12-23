# Example: RealWorld (Conduit), FastAPI to Axum 0.8 (Rust)

A Rust port (Axum, Tokio, sqlx with PostgreSQL) of the FastAPI RealWorld backend
[nsidnev/fastapi-realworld-example-app](https://github.com/nsidnev/fastapi-realworld-example-app) (MIT, commit
`029eb77`), proven by `rwa prove api` **in this repository's CI on a GitHub-hosted ubuntu runner**. Pack:
[packs/fastapi-to-axum](../../packs/fastapi-to-axum).

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| FastAPI 0.79.1 + pydantic 1.9.2 + uvicorn 0.18.2 + asyncpg on Python 3.9 + PostgreSQL 17 | Axum 0.8 + Tokio + sqlx-postgres 0.8.6 (Rust 1.92) + PostgreSQL 17, same schema | 1025 of 1025 (verdict `pass`) | 0 / 0 / 0, one waiver (`corpus-cascade-both-sides`) | 0 of 988 requests differ between two runs of the original |

The report is [results/proof-report.v0.json](results/proof-report.v0.json), the board
[results/report.html](results/report.html), the agent file `results/findings.json`: the artifact of the ledger run
[50984499295](https://github.com/farisbasha/rewrite-anything/actions/runs/50984499295) from `main` (commit a5ed4c1b,
entry `fastapi-to-axum/2026-12-22-50984499295` on the `proofs` branch, workflow "API proof (hosted)"), before the
list corpus. Since issue 937 the proof also replays `examples/corpora/realworld-lists.api.json`: the branch run
[51204353879](https://github.com/farisbasha/rewrite-anything/actions/runs/51204353879) gave 1092 of 1092, noise floor
0 of 1054, findings 0 / 0 / 0; the committed report follows with the next ledger run from `main`. Pre-registration, port log and planted defects:
[packs/fastapi-to-axum/proof](../../packs/fastapi-to-axum/proof).

## What is compared

The RealWorld Bruno collection, the `flow/`, `edge/`, `cors/` and `quirks/` requests of other RealWorld proofs and
`examples/corpora/realworld-edges.api.json` and `examples/corpora/realworld-lists.api.json` (21 articles by one author,
listed and paged), imported through `examples/adapters/config-requests`, plus 128 `fapi/`
requests written for FastAPI and pydantic 1 behaviour; up to 8 generated probes per request; six tables and three
counts read from each side's database; the access matrix. The list is in
[packs/fastapi-to-axum/proof/PREREG.md](../../packs/fastapi-to-axum/proof/PREREG.md), committed before the port.

## How the port was made

From the original's source and the pinned library sources, not from its recorded answers. Axum is only the HTTP
server: one fallback handler does what Starlette 0.19 does in front of the endpoints (routing with its 405, 404 and
307 slash redirect, CORS, the 500 page, `port/src/main.rs`, `port/src/http.rs`). The request body is parsed the way
CPython's `json` does (`port/src/pyjson.rs`) and validated with pydantic 1.9's rules and texts (`port/src/pyd.rs`,
`port/src/validators.rs`); dependencies run in FastAPI's order with its cache (`port/src/handlers.rs`); tokens,
salted bcrypt (`port/src/auth.rs`) and python-slugify (`port/src/slug.rs`) follow the original's libraries; the
SQL is the original's aiosql and PyPika text (`port/src/db.rs`). The first hosted run passed every item.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-fastapi-to-axum out     # report, findings, board, logs in ./out
```

Fast loop while fixing: add `--no-probes --noise-runs 0`. Containers, network and images are named `rwa-fa2-*`;
the original answers on 18361, the port on 18362 (each behind an nginx front with a fixed `Host`). Planted defects:
`node scripts/api-proof/mutants.mjs examples/api-fastapi-to-axum` (`rig/mutants.json`).

## Limits and licences

The original reads an article's tags without `ORDER BY`, so its `tagList` order is whatever plan PostgreSQL picks:
insertion order on a fresh database, byte order once autoanalyze has written table statistics. The proof compares the
fresh-database order: the rig runs PostgreSQL with `autovacuum=off` (a reset truncates the tables, and statistics from
the run before would otherwise change the plan of the next run, issue 937), and the port sends the same SQL text, so
it gets the same plan. A deployed original with statistics can answer in the other order.

One waiver, `corpus-cascade-both-sides`, the shared RealWorld one: the Bruno collection expects a second article with
the same title to get its own slug; this original answers 400, so the follow-up request goes out with the
placeholder on both sides. Not compared: FastAPI's documentation pages, slugs of titles whose transliteration
differs between the original's table and the `deunicode` crate, e-mail domains outside ASCII, malformed HTTP, load.
Licences: the original is MIT (`port/LICENSE-original`), the port MIT (`port/Cargo.toml`); its crates are those of `examples/api-laravel-to-axum` plus `deunicode` (BSD-3-Clause).
