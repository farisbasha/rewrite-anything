# Planted defects

A proof that cannot fail proves nothing. The eight defects and the requests each was expected to show up in were fixed in
[PREREG.md](PREREG.md) ("Planted defects") before the port existed; one was registered as an expected miss, and one prediction
was changed from missed to caught in a dated amendment written before any seeded-defects run (`options-wildcard-misses-root`,
after the first port run showed that the OPTIONS route's form decides a 400's text).

Each defect goes into a fresh copy of the final port, one at a time (`scripts/api-proof/mutants.mjs` with the table in
[rig/mutants.json](../../../examples/api-express4-to-express5/rig/mutants.json)); the copy is built, started next to the
original with fresh databases, and judged with the corpus, the access matrix and the mail sink (`--no-probes --noise-runs 0`).
"Caught" means at least one finding. A control row comes first: the port unchanged, judged the same way. It is clean, so a
"caught" below is the defect, not the run. All verdicts:
[results/mutants.json](../../../examples/api-express4-to-express5/results/mutants.json).

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| query-getter-not-copied | no own, writable `req.query` per request (`request.01`) | port/src/app.js | every request | caught | |
| query-parser-simple | `query parser` not set back to `extended` (`request.02`) | port/src/app.js | list/operator-in-query, list/bracket-array, list/nested-object | caught | |
| body-not-defaulted | `req.body` not set to `{}` when nothing was parsed (`request.03`) | port/src/app.js | the six no-body and text-plain requests | caught | |
| urlencoded-extended-dropped | `express.urlencoded()` without `{ extended: true }` (`request.04`) | port/src/app.js | auth/login-form-nested-email | caught | |
| options-wildcard-misses-root | the OPTIONS route as `'/*splat'` (`routing.01`) | port/src/app.js | http/bad-percent (amended prediction) | caught | |
| send-status-signature | `createUser` answers `res.send(httpStatus.CREATED, user)` (`response.01`) | port/src/controllers/user.controller.js | write/admin-creates | caught | |
| req-param-kept | `getUser` reads `req.param('userId')` (`request.05`) | port/src/controllers/user.controller.js | user/admin-gets-ben, user/ben-gets-self, user/unknown-id, user/fay-stored-name | caught | |
| catch-async-dropped | `getUser` without its `catchAsync` wrapper (`errors.01`) | port/src/controllers/user.controller.js | none (miss predicted) | missed | As registered: Express 5 passes the rejected promise to the same error handler, so every answer is the same. The defect is a difference only on Express 4. |

7 of 8 caught; the one miss was predicted. Items that failed, from each defect's findings:

- `query-getter-not-copied`: 142 findings; every request answers 500 (xss-clean throws on assigning `req.query`); as predicted.
- `query-parser-simple`: list/47-operator-in-query, list/48-bracket-array, list/49-nested-object (400 text); as predicted.
- `body-not-defaulted`: auth/06-login-no-body, register/16-no-body, register/17-text-plain-body, tokens/26-logout-no-body,
  write/66-admin-creates-no-body, write/72-ben-patch-no-body (500 where Express 4 answers 400); as predicted. The body probes
  predicted with them are not run in a seeded-defects run (`--no-probes`).
- `urlencoded-extended-dropped`: auth/08-login-form-nested-email (400 text); as predicted.
- `options-wildcard-misses-root`: http/94-bad-percent (400 text names the segment, not the path); as amended.
- `send-status-signature`: write/63-admin-creates (200 with body `201`), and the lists after it (one more user: the delete of that
  user found no captured id); as predicted.
- `req-param-kept`: user/55, 56, 58, 61, 62 and write/81 (500); as predicted.

How it ran: hosted "API seeded defects" run [51354829813](https://github.com/farisbasha/rewrite-anything/actions/runs/51354829813)
(`gh workflow run api-mutants.yml --ref express5-port -f pair=api-express4-to-express5`), 23 December 2026, on the final port
tree. Two earlier runs wrote no table: [51351053180](https://github.com/farisbasha/rewrite-anything/actions/runs/51351053180) (the
rig did not call a 500-only side ready) and [51354112190](https://github.com/farisbasha/rewrite-anything/actions/runs/51354112190)
(the readiness fix stopped the rig under `set -e`); see PREREG "Amendments".
