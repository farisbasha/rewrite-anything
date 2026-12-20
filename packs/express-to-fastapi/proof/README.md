# Proof

Report: [proof-report.v0.json](../../../examples/api-express-to-fastapi/results/proof-report.v0.json) (schema v0), board:
[report.html](../../../examples/api-express-to-fastapi/results/report.html). Produced by the workflow "API proof
(hosted)" on a GitHub-hosted ubuntu runner, run
[50665908226](https://github.com/farisbasha/rewrite-anything/actions/runs/50665908226), 20 Dec 2026, judge and port
from the pull request branch (commit 18cb551b).

Status: experimental until the proof is run from `main` and written to the ledger. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md) for what each status needs.

## Result

675 of 675 items pass (verdict `pass`), 0 high, 0 medium, 0 low findings; noise floor 0 of 650 requests differ between
two runs of the original. 278 requests per side (the RealWorld collection, the `flow/`, `edge/`, `cors/` and `quirks/`
requests of the express-to-fastify, express-to-go and express-to-axum configs, imported unchanged) and 372 generated
probes; the one waiver is the shared `corpus-cascade-both-sides`. Stack measured in the image: FastAPI 0.168.2,
SQLAlchemy 2.1.10, Python 3.12.16. Planted defects: 19 of 20 caught, each as predicted after amendment 1
([DEFECTS.md](DEFECTS.md), run 50663625555).

## Not covered

- Load, latency and concurrency (requests are sent one at a time).
- Headers outside the compared list and the judge's default families: `X-Powered-By`, `ETag` (ported, checked with
  `curl` only), `Date`, `Content-Length`, conditional GETs.
- The JSON key order inside a body (bodies are compared parsed) and the exact timestamp and id values (masked).
- Request bodies over 100 kB, compressed request bodies (the port inflates gzip and deflate but not brotli, never
  compared), charsets other than UTF-8 (one Latin-1 request).
- Passwords longer than 72 bytes (planted defect `bcrypt-long-password-error` missed; a unit test covers it).
- `PUT /api/user` with keys other than `email`, `username`, `bio`, `image` that are model attributes (`id`,
  `createdAt`): the original's Sequelize setters are not reproduced; no request sends them.
- The frontend of the repository and the production static file serving (`NODE_ENV=production`).
- One application only; nothing here says FastAPI is faster or better than Express.
