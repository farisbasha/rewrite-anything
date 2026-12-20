# Proof

Report: [proof-report.v0.json](../../../examples/api-spring-to-fastapi/results/proof-report.v0.json) (schema v0, check
it with `rwa report validate <file>`), board: [report.html](../../../examples/api-spring-to-fastapi/results/report.html),
agent file `findings.json` next to them. Produced by the hosted workflow "API proof (hosted)" from `main` on a GitHub-hosted
ubuntu runner, ledger run [50688311286](https://github.com/farisbasha/rewrite-anything/actions/runs/50688311286) (entry
`spring-to-fastapi/2026-12-20-50688311286` on the `proofs` branch, attested, judge and port commit 39566c7d).

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

652 of 652 items pass at the default thresholds (623 requests: 267 from the corpus, 356 generated probes; 6 database
tables; 23 access-matrix rows), 0 findings, one waiver (`corpus-cascade-both-sides`, 18 items, from the shared
Spring config). Noise floor: 0 of 623 requests differ between two runs of the original. The pass criteria of
[PREREG.md](PREREG.md) are met as written; no amendment. The first judged run (PORT-LOG entry 5, run 50682906283), the branch run before the merge
(50685168707) and the ledger run from `main` gave the same numbers. Planted defects (hosted run 50685142275): 17 of 20 caught, the 3
misses predicted before any run ([DEFECTS.md](DEFECTS.md)).

## Not covered

- `/graphql` and `/graphiql`: not served by the port, not requested by the corpus.
- HSTS (Spring writes it on HTTPS only; the rig speaks HTTP); `Date`, `Server`, `Content-Length` and `Connection`,
  which the judge leaves out by design (uvicorn runs with `--no-server-header`).
- FastAPI's `/docs`, `/redoc` and `/openapi.json`: turned off in the port, so they answer as unknown routes.
- Load, latency, memory, start time and concurrent requests: the corpus is sequential and the port runs one uvicorn
  worker on one SQLite file.
- Methods other than GET in the access matrix.
- A title with a whitespace character outside ASCII, lists longer than 100 articles (the `limit` cap) and
  `updated_at` after an article update: invisible to this corpus (the three predicted misses of DEFECTS.md).
- Another database engine, JPA or Hibernate originals (this original uses MyBatis), and Pydantic response models: a
  second application such as raeperd/realworld-springboot-java (JPA) would test the data rules again.
- Spring Boot 3 and Spring Security 6 originals: their default headers differ (`X-XSS-Protection: 0`); the headers
  rules are calibrated on Spring Security 5.6.
