---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Express 4 to Express 5: route strings

Express 5 matches route strings with path-to-regexp 8. A string Express 4 accepted can throw when the route is registered, so
the process exits before it answers anything. Search every `app.*`, `router.*` and `app.route` string first.

| id | Express 4 | Express 5 | Why |
|---|---|---|---|
| routing.01 | `app.options('*', cors())`, `app.get('*', spa)`, `router.all('/*')` | a name: `'/*splat'` (below the root only) or `'/{*splat}'` (the root too); to keep Express 4's errors exactly, a `RegExp` with one capture of the whole path, `/^(\/.*)$/` | An unnamed `*` throws `Missing parameter name` at start (bare-bump scout, run 51345692343). Express 4 decoded `'*'` as one value, so a bad percent escape answered 400 `Failed to decode param '/v1/users/%E0%A4%A'`; `'/{*splat}'` decodes segment by segment and names only `'%E0%A4%A'` (port run 51346741137, 10 findings). |
| routing.02 | `'/:id?'`, `'/:file.:ext?'` | `'{/:id}'`, `'/:file{.:ext}'` | `?` throws `Unexpected ?` at start. |
| routing.03 | `'/:id(\\d+)'`, `'/[a\|b]/:slug'` | check the value in the handler, or a list of strings, or a `RegExp` route | Regexp characters in strings are gone; `()[]?+!` are reserved and throw. |
| routing.04 | `req.params[0]` of a `*` route | `req.params.splat`, an **array** of segments; join with `/` if the code expects a string | Wildcard values changed type; unmatched optional params are now absent, not `undefined`. |
| routing.05 | `app.del(path, fn)` | `app.delete(path, fn)` | `app.del` is undefined in Express 5: `TypeError` at start. |
| routing.06 | `app.param(fn)`, `app.param(':name', fn)` | `app.param('name', fn)`; move custom matching into middleware | The function form and the leading colon were removed. |

Measured here (node-express-boilerplate): only `routing.01` is reached, `app.options('*', cors())` in `src/app.js`. Its CORS
answer is never the one sent (`app.use(cors())` before it answers every `OPTIONS` request), but the route still decodes every
request's path, so its form decides the text of the 400 for a bad percent escape, and its `'*'` stops the start.
