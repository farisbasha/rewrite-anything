# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, a sample port, or an upstream doc.

| Mapping | What it covers | Evidence |
|---|---|---|
| [routing.md](routing.md) | route strings under path-to-regexp 8: `*`, `?`, regexp characters, wildcard values, `app.del`, `app.param` | [Express migration guide](https://expressjs.com/en/guide/migrating-5.html) ("Path route matching syntax", "app.del()", "req.params"); bare-bump scout [51345692343](https://github.com/farisbasha/rewrite-anything/actions/runs/51345692343) |
| [request.md](request.md) | `req.query` getter and parser, `req.body` undefined, `urlencoded` default, `req.param`, `req.host`, `req.params` | [Express migration guide](https://expressjs.com/en/guide/migrating-5.html) ("req.query", "req.body", "express.urlencoded", "req.param(name)", "req.host", "req.params"); `xss-clean` 0.1.1 `lib/index.js` and `express-mongo-sanitize` 2.1.0 `index.js` (both assign `req.query` in strict mode) |
| [response.md](response.md) | removed `res.send`/`res.json` signatures, `res.redirect('back')`, `res.status` range, `sendfile`, dotfiles, `clearCookie`, `vary` | [Express migration guide](https://expressjs.com/en/guide/migrating-5.html) (the "Removed" and "Changed" sections of each) |
| [errors.md](errors.md) | rejected promises from handlers and middleware | [Express migration guide](https://expressjs.com/en/guide/migrating-5.html) ("Rejected promises handled from middleware and handlers") |
| [dependencies.md](dependencies.md) | what to bump and what to keep | [Express migration guide](https://expressjs.com/en/guide/migrating-5.html) ("Installation"); sanitizer sources above |
