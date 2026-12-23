# Proof

Report: [proof-report.v0.json](../../../examples/api-fastapi-to-axum/results/proof-report.v0.json) (schema v0, check it
with `rwa report validate <file>`), board: [report.html](../../../examples/api-fastapi-to-axum/results/report.html),
agent file `findings.json` next to them. Produced by the hosted workflow `API proof (hosted)` on a GitHub-hosted
ubuntu runner; the run is named in [examples/api-fastapi-to-axum/README.md](../../../examples/api-fastapi-to-axum/README.md).

Status comes from the proof ledger, not from this file. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

Ledger run [50984499295](https://github.com/farisbasha/rewrite-anything/actions/runs/50984499295) from `main` (entry
`fastapi-to-axum/2026-12-22-50984499295` on the `proofs` branch, judge and port commit a5ed4c1b), and the branch run
50975769264 before it (generated probes and a noise run): 1025 of 1025 items, noise floor 0 of 988, findings
0 / 0 / 0, the one pre-registered waiver (`corpus-cascade-both-sides`). With the 21-article list corpus and the rig's
PostgreSQL at `autovacuum=off` (issue 937, PREREG.md Amendments), branch run
[51204353879](https://github.com/farisbasha/rewrite-anything/actions/runs/51204353879): 1092 of 1092, noise floor 0 of
1054, findings 0 / 0 / 0; the committed report follows with the next ledger run from `main`. The fast run before it (50974726494, no
probes, no noise run): 473 of 473. Pre-registration: [PREREG.md](PREREG.md). Port log: [PORT-LOG.md](PORT-LOG.md).
Planted defects: 22 of 23 caught, see [DEFECTS.md](DEFECTS.md).

## Not covered

- FastAPI's documentation pages (`/docs`, `/redoc`, `/openapi.json`): the port keeps them as routes for 405 and the
  slash redirect but does not serve them.
- Slugs of titles whose transliteration differs between the original's `text_unidecode` table and the `deunicode`
  crate the port uses (characters beyond the Basic Multilingual Plane are dropped); the corpus's non-ASCII titles agree.
- E-mail domains outside ASCII: the port approximates the UTS 46 mapping with NFKC and lower case.
- An article's `tagList` order on an original whose tables have statistics: its tag query has no `ORDER BY`, and the
  proof compares the order of the fresh-database plan (the rig's PostgreSQL runs with `autovacuum=off`).
- Feed order: the corpus creates articles in time order, so dropping the feed's `ORDER BY` is not seen (DEFECTS.md,
  `feed-unordered`).
- Malformed HTTP that uvicorn and h11 answer before the application; load, latency and concurrent requests (the
  corpus is sequential); another database than PostgreSQL 17.
