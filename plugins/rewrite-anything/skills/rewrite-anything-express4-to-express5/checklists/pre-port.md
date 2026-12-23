---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Before the port

- pre-port.01 The original builds and runs on this machine with its own lock file, on Node 18 or later (`deps.03`).
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 Grep the route strings for `*`, `?`, `(`, `[`, `+`, `!` and `app.del`/`app.param(`: each one is a `routing.*` change, and any one of them stops the start.
- pre-port.05 Grep for every writer of `req.query` (`req.query =`, `req.query.x =`, `delete req.query`, `Object.assign(req`, sanitizer and validator middleware): if there is one, `request.01` comes first.
- pre-port.06 Grep for readers of `req.body` that run without a parsed body (GET, DELETE, no content type) and for nested query or form keys (`[` in clients' URLs and forms): `request.02` to `request.04`.
- pre-port.07 Grep for `res.send(`/`res.json(` with two arguments or a number, `req.param(`, `'back'`, `sendfile`: `response.*`, `request.05`.
