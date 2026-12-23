---
when: phase=plan|port, mode=api
level: must
check: rwa prove api
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Express 4 to Express 5: dependencies

| id | Express 4 | Express 5 | Why |
|---|---|---|---|
| deps.01 | `"express": "^4.x"` | `"express": "^5.x"`, the lock updated by the package manager (`yarn add express@^5`, `npm install express@^5`); every other locked version kept | One cause per difference. In the sample, yarn changed only Express's own tree (body-parser 2.4.0, router 2.3.0, path-to-regexp 8.4.2, qs 6.17.2, send 1.2.1, serve-static 2). |
| deps.02 | middleware that assigns `req.query`: `xss-clean` 0.1, `express-mongo-sanitize` 2.x, Joi/celebrate validators that `Object.assign(req, value)` | keep them, after `request.01` | Without `request.01` every request answers 500 (`xss-clean` assigns `req.query` on each request, in strict mode). |
| deps.03 | Node 14 or 16 | Node 18 or later | The migration guide's "Installation": Express 5 needs Node.js 18 or higher. Change the runtime in its own step, before the Express bump. |
