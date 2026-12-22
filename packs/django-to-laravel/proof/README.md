# Proof

Report: [proof-report.v0.json](../../../examples/api-django-to-laravel/results/proof-report.v0.json) (schema v0, check
it with `rwa report validate <file>`), board: [report.html](../../../examples/api-django-to-laravel/results/report.html),
agent file `findings.json` next to them. Produced by the hosted workflow "API proof (hosted)" on a GitHub-hosted ubuntu
runner: ledger run [51064265319](https://github.com/farisbasha/rewrite-anything/actions/runs/51064265319) from `main`
(judge and port commit faa36a04, entry `django-to-laravel/2026-12-22-51064265319` on the `proofs` branch). The
report is the ledger entry's `report.json` byte for byte.

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

470 of 470 items pass at the default thresholds, with 0 findings and no waiver. The items are 417 requests (166 from
the corpus, 251 generated probes), 6 database tables with the named checks `sessions` and `users_without_session`, and
46 access-matrix rows. Noise floor: 0 of 417 requests differ between two runs of the original. Both sides answered the
same statuses: 90 x 200, 49 x 201, 15 x 204, 9 x 400, 73 x 401, 10 x 403, 80 x 404, 9 x 405, 6 x 409, 47 x 422 and
29 x 500. The runs before it gave the same: the fast loop (run 50986938332, no probes) 219 of 219, and the branch runs
50990652842 (port 797a28d6) and 51055338585 (port 81eb3de3, after the rebase on `main`) 470 of 470. Planted defects (hosted runs 50990932714 and 51011622823): 18 of 24 caught, the 6 misses predicted
before any run ([DEFECTS.md](DEFECTS.md)).

## Not covered

- The Django admin, `/docs`, `/openapi.json` and jwt-ninja's `/auth/*` endpoints: not served by the port, not
  requested by the corpus.
- CORS requests with an `Origin` and preflights: the corpus sends none, so only `Vary: origin` is proven. The port
  sends `Access-Control-Allow-Origin: *` for an `Origin`, ported from the source but unproven, and does not answer
  django-cors-headers' preflight.
- Paths with a trailing slash, non-ASCII titles (Django's `slugify`), a username of 31 to 60 non-ASCII characters, a
  timestamp on a whole second, a webhook that answers an error, favoriting an article twice (the original's 500):
  the corpus never reaches them (all but the last are predicted misses in DEFECTS.md).
- JSON `NaN` and `Infinity`, integers beyond 64 bits, a body in UTF-16 or with a byte order mark: the corpus sends
  none of them.
- Headers the judge leaves out by design (`Date`, `Server`, `X-Powered-By`, `Content-Length`, `Connection`).
- Load, latency, memory, start time and concurrent requests: the corpus is sequential, and the port runs on PHP's
  built-in server with 4 workers, not PHP-FPM.
- The original on another database (PostgreSQL only), and Django REST framework originals (serializers, viewsets):
  a second application would test the validation rules again.
