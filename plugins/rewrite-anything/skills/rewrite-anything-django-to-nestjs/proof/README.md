# Proof

Report: [proof-report.v0.json](../../../examples/api-django-to-nestjs/results/proof-report.v0.json) (schema v0, check
it with `rwa report validate <file>`), board: [report.html](../../../examples/api-django-to-nestjs/results/report.html),
agent file `findings.json` next to them. Produced by the hosted workflow "API proof (hosted)" on a GitHub-hosted
ubuntu runner, run [50984834511](https://github.com/farisbasha/rewrite-anything/actions/runs/50984834511) from the
pull request's branch (judge and port commit 2912602b, after a rebase on `main`). Ledger run
[51040970429](https://github.com/farisbasha/rewrite-anything/actions/runs/51040970429) from `main` (commit 88c29583,
entry `django-to-nestjs/2026-12-22-51040970429` on the `proofs` branch): 470 of 470, noise floor 0 of 417, the same.

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

470 of 470 items pass at the default thresholds (417 requests: 166 from the corpus, 251 generated probes; 6 database
tables with the named checks `sessions` and `users_without_session`; 46 access-matrix rows), 0 findings, no waiver.
Noise floor: 0 of 417 requests differ between two runs of the original. Side effects: 31 captured on each side (mail
and webhook calls), the same. The first port (run 50850566639, commit 4b5ba776) also gave 470 of 470 but did not have
the registered NestJS structure; it is not the reported result (PORT-LOG entry 2).
Planted defects (hosted runs 50988353228 and 51032772992): 15 of the 20 registered defects caught, the 4 predicted
misses missed, and one wrong prediction (`count-as-string`: the patch changed nothing in this port; replanted and
caught), see [DEFECTS.md](DEFECTS.md).

## Not covered

- The Django admin, `/docs`, `/openapi.json` and jwt-ninja's `/auth/*` endpoints: the port serves them from the
  source (`/openapi.json` only as a minimal document), but the corpus requests none of them.
- CORS requests with an `Origin` and preflights: the corpus sends none, so only `Vary: origin` is proven.
- Favoriting an article twice (the original's 500), a username of 31 to 60 non-ASCII characters, a timestamp on a
  whole second, a webhook sent after the answer: invisible to this corpus (the predicted misses of DEFECTS.md).
- JSON `NaN` and `Infinity`, a body in UTF-16 or with a byte order mark, pydantic's union errors for a wrong-typed field
  in `PUT /api/user`: the corpus sends none of them.
- Headers the judge leaves out by design (`Date`, `Server`, `X-Powered-By`, `ETag`, `Content-Length`, `Connection`).
- Load, latency, memory, start time and concurrent requests: the corpus is sequential.
- Methods other than GET in the access matrix.
- The original on another database (PostgreSQL only), and Django REST framework originals (serializers, viewsets):
  a second application would test the validation rules again.
