# Proof

Pre-registered in [PREREG.md](PREREG.md): wealth-tracker's server (MIT, pinned at a362316d), Fastify 4.29.1 and its five
`@fastify` plugins upgraded in place to Fastify 5, 116 requests with generated probes, the access matrix and the SQLite tables of
both sides. The proof folder is [examples/api-fastify4-to-fastify5](../../../examples/api-fastify4-to-fastify5/).

The pack's status comes from the proof ledger (`rwa ledger show fastify4-to-fastify5`), written only by the hosted run on `main`.

## Result

Runs on the port's branch with the final corpus (PREREG amendments 11 and 12), 25 December 2026:

- The port: MATCH, 505 of 505 items pass, no finding, noise 0
  ([run 51736615306](https://github.com/farisbasha/rewrite-anything/actions/runs/51736615306)). The report and board
  are in `examples/api-fastify4-to-fastify5/results/`.
- A/A, the original in the port's place: 505 of 505, noise 0
  ([run 51736611191](https://github.com/farisbasha/rewrite-anything/actions/runs/51736611191)).
- Planted defects: 6 caught, 1 expected miss, 1 not run, of 8 pre-registered; 5 of 8 against the predictions made
  before the scouts ([DEFECTS.md](DEFECTS.md),
  [run 51736618887](https://github.com/farisbasha/rewrite-anything/actions/runs/51736618887)).

These are branch runs, not the proof: the pack's status comes from the hosted run on `main`. The three scouts and what
they changed are in PREREG, amendment 2. Earlier runs of the port, on its branch, all superseded: the first port proof
on 115 requests ([51650313903](https://github.com/farisbasha/rewrite-anything/actions/runs/51650313903), 415/415); the
proof that failed on `/api//heart`
([51659376328](https://github.com/farisbasha/rewrite-anything/actions/runs/51659376328), 449/455, fixed by
`plugins.08`); the runs of amendment 7, for information (PREREG amendment 8); the runs of amendment 8 (504/504, before
the `__proto__` request of amendment 11); the port as reviewed, 504/505 on that request
([51735851774](https://github.com/farisbasha/rewrite-anything/actions/runs/51735851774)).

Read before the port, against the order the pre-registration set: the scouts' results were read before any port file was
written (it said after the port's first hosted run), because the A/A run failed and the rig had to be fixed first. Port
changes that answer a difference only a scout showed are marked "learned from a scout" in [PORT-LOG.md](PORT-LOG.md). The
patches of the planted defects (`rig/mutants.json`) came with the port commit (24 December, 19:10Z), after the scouts were
read; the defects themselves were fixed in PREREG before.

Rules: 4 of 9 compared differences predicted; 4 of 10 counting `Connection: close`. Predicted: the embedder policy, the
HSTS max-age, the empty-body `DELETE`, the dotfile. Missed, three in the scouts: the path semicolon (`request.01` was
wrong, amendment 2), the malformed-JSON `code` and message, the 415 wording; one in the port's proof run: the 403 of
`@fastify/static` 11 on a non-canonical path (`plugins.08`, amendment 5); and the `__proto__` answer (amendment 11,
found in review). The tenth, outside what the comparator reads and predicted by no rule: `Connection: close` after a
content-type parser error on Fastify 5 (PREREG, "Not compared").

Every request carries its session cookie in its own `Cookie` header, a workaround for #1172 (PREREG amendment 5). That
added auth probes to every endpoint, which took the cap from other probe kinds until amendment 8 left out
`auth-wrong-scheme` (a repeat of the request for a cookie, #1189) and raised the cap to 8; the counts before and after are
in amendment 8.

The mask on nine export timestamps (amendment 2) is removed now that the timestamp normaliser reads Sequelize's SQLite
shape (#1162, amendment 7).

## Not covered

- The client (a Vue single-page application) and its build: a fixed stand-in folder is served in its place.
- AI advice with a key (an outside API), the rate limiter's 429 and ban answers, session expiry, timing, concurrency, performance.
- A JSON body with `"constructor": null`: Fastify 4 answered 400 "Cannot convert undefined or null to object", a bug of
  secure-json-parse 2.7.0 (fixed upstream in fastify/secure-json-parse#142); 4.1.1 lets the body through, and the port
  does not copy the bug (`request.07`). The corpus sends none.
- A bodiless `DELETE` or `OPTIONS` with a content type other than JSON (`request.02`), and a body sent with no
  `Content-Type` header at all (`request.08`): not restored and not sent by the corpus.
- Fastify 5 changes the application does not reach, so the rules for them rest on the migration guide only: full JSON
  schemas and `jsonShortHand`, type providers, `date-time` and `time` formats with a timezone, the logger options (no logger
  instance), `listen()` with one options object, trailers, `request.routeOptions` in place of `routeConfig` and
  `routeSchema`, the `reply.redirect(url, code)` signature, `reply.sent`, version constraints, the order of `HEAD` routes,
  `request.connection`, `reply.getResponseTime()`, `hasRoute`, reference types in decorators, mixing callback and promise
  plugins, `request.host`, `hostname` and `port`, `getDefaultRoute` and `setDefaultRoute`, custom HTTP methods, Node 20 or
  newer.
- Other Fastify 4 versions than 4.29.1, other Node versions than 22, Bun (upstream's image runs the compiled server with Bun).
