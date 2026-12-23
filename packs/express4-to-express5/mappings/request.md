---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Express 4 to Express 5: the request object

Express 5 reads the query and the body differently. Nothing throws at start: the differences show only in answers, so put these
in place before any endpoint is compared, in `app.js`, before the first middleware that reads them.

| id | Express 4 | Express 5 | Why |
|---|---|---|---|
| request.01 | `req.query` is a plain object set once per request; middleware may assign it (`req.query = clean(req.query)`, `Object.assign(req, value)`) or change it (`req.query.page = 1`, `delete req.query.x`) | before such middleware: `app.use((req, res, next) => { Object.defineProperty(req, 'query', { value: req.query, writable: true, enumerable: true, configurable: true }); next(); })` | Express 5's `req.query` is a getter without a setter that parses the URL again on every read: assignment throws in strict code (`xss-clean`, `express-mongo-sanitize`), and changes to the object it returned are lost on the next read. |
| request.02 | default query parser `extended` (qs): `a[b]=1` is `{a: {b: '1'}}`, `a[]=1` is `{a: ['1']}` | `app.set('query parser', 'extended')` unless every query is flat | The default is now `simple` (node:querystring): the key stays `'a[b]'`, so validation, filters and sanitizers see other keys. |
| request.03 | `express.json()` and `express.urlencoded()` set `req.body = {}` on every request, parsed or not | after the parsers: `app.use((req, res, next) => { if (req.body === undefined) req.body = {}; next(); })`, or fix every reader of `req.body` | body-parser 2 leaves `req.body` undefined when it parsed nothing (no body, another content type): `req.body.email` throws, and a validator that picks `req.body` skips the body schema. |
| request.04 | `express.urlencoded()` (extended by default, with a deprecation warning) | `express.urlencoded({ extended: true })` when forms carry `a[b]=` fields | The default is now `extended: false`. |
| request.05 | `req.param('id')` (params, then body, then query) | read the one source: `req.params.id`, `req.body.id` or `req.query.id` | `req.param` is gone: `TypeError: req.param is not a function`, a 500. |
| request.06 | `req.host` without the port | `req.hostname` for the name; `req.host` now keeps the port | Code that builds URLs or compares hosts from `req.host` gets `host:port`. |
| request.07 | `req.params` is a normal object | a null-prototype object for string paths: `req.params.hasOwnProperty(...)` throws; use `Object.hasOwn` | Changed prototype. |
| request.08 | a JSON body that is not an object or array (`null`, `1`, `"x"`) answers 400 `Unexpected token 'n', "#" is not valid JSON` (body-parser 1.19 on Node 20 and later prints its `#` placeholder) | if the error text reaches clients: before the error handler, rebuild body-parser 1's text from `err.body` for `err.type === 'entity.parse.failed'` when the first non-blank character is not `{` or `[` | body-parser 2.4.0 quotes the rejected body: `"null" is not valid JSON`. Reproduced exactly for 11 bodies against body-parser 1.19.0 (checked); port run 51346741137 showed it on 10 `body-null` probes. |
