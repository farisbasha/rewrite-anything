# Proof

Pre-registered in [PREREG.md](PREREG.md): node-express-boilerplate (MIT, pinned at 179ae84e), Express 4.17.1 upgraded in place
to Express 5.3.0, 94 requests with generated probes and the access matrix against a MongoDB per side. The proof folder is
[examples/api-express4-to-express5](../../../examples/api-express4-to-express5/).

The pack's status comes from the proof ledger (`rwa ledger show express4-to-express5`), written only by the hosted run on `main`.

## Result

| Run | Where | Result |
|---|---|---|
| [51345692343](https://github.com/farisbasha/rewrite-anything/actions/runs/51345692343) | hosted, branch `express5/scout-bump`: `express` bumped, nothing else | the Express 5 side never starts (`Missing parameter name at index 1: *`) |
| [51345629515](https://github.com/farisbasha/rewrite-anything/actions/runs/51345629515) | hosted, branch `express5/scout-aa`: the original in the port's place (A/A) | 329 of 359, 0 findings, noise 0; 30 cascades from a corpus error (PREREG amendment) |
| [51346741137](https://github.com/farisbasha/rewrite-anything/actions/runs/51346741137) | hosted, branch `express5-port`, the port as first written, old corpus | 309 of 359, 20 low findings (two error texts), 30 cascades |
| [51351046897](https://github.com/farisbasha/rewrite-anything/actions/runs/51351046897) | hosted, branch `express5-port`, port tree `5b2a5fce` | **359 of 359** |
| [51354823539](https://github.com/farisbasha/rewrite-anything/actions/runs/51354823539) | hosted, branch `express5-port`, the same port tree, final rig | **359 of 359** ([report](../../../examples/api-express4-to-express5/results/proof-report.v0.json)) |

Run 51354823539 (GitHub-hosted ubuntu, node 22.24.0, express 5.3.0, MongoDB 5.0.31): 359 of 359 items pass (94 requests, 249
probes, 16 access-matrix items), 0 findings, noise floor 0 of 343, two mails per side in the sink, no waiver, mask or normaliser.
A run on a branch never writes the ledger.

## Ledger runs from `main`

| Run | Port | Result |
|---|---|---|
| [51362231670](https://github.com/farisbasha/rewrite-anything/actions/runs/51362231670) | `2c5f9656`, port tree `5b2a5fce` (the tree of the branch runs) | pass, 359 of 359, noise 0 |
| [51374254339](https://github.com/farisbasha/rewrite-anything/actions/runs/51374254339) | `3451ef7e`, port tree `d98af013` (the lock with the Dependabot fixes of #1055) | **pass, 359 of 359**, 0 findings, noise floor 0 of 343, no waivers |

Both are in the proof ledger (23 December 2026). The report is the newest one: [proof-report.v0.json](proof-report.v0.json).

Planted defects: [DEFECTS.md](DEFECTS.md), 7 of 8 caught, the one miss (`catch-async-dropped`) predicted in the
pre-registration, the control clean. Port findings and the rules they became: [PORT-LOG.md](PORT-LOG.md).

## Not covered

- Views and templates (`res.render`), static files and dotfiles, cookies and sessions, `res.redirect('back')`, `req.host`,
  uploads, streaming, websockets: the application has none of them.
- `app.del`, `req.param()` and the removed `res.send` signatures: the application uses none of them; two are planted defects
  (`req-param-kept`, `send-status-signature`), `app.del` and the route strings that stop the start are not (the runner records
  a port that does not start as an error, not a catch).
- Mail beyond the two the corpus sends (forgot password, send verification); no planted defect touches mail.
- Production mode (`NODE_ENV=production` hides some error texts), rate limiting (on in production only), concurrency, performance.
- Other Express 4 versions than 4.17.1 and other Node versions than 22.
