---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: packs/mongoose-to-prisma/proof/PORT-LOG.md
---
# Behaviour to keep

What the original does that a tidy port would change. Sample: the RealWorld backend, port log entries 2 and 9.

| id | Original | Port | Why |
|---|---|---|---|
| keep.01 | a Mongoose 4 promise chain without `.catch` (mpromise swallows the error) | end the chain with an empty `.catch` that leaves the request open | On native promises Node 15+ exits on an unhandled rejection; the original keeps serving and that one request never answers. |
| keep.02 | `res.json(...)` after a create | 200, not 201 | The original never sets 201. |
| keep.03 | `res.sendStatus(404)` / `403` from a param loader or a handler | the text bodies `Not Found` and `Forbidden` | The JSON 404 is only for unknown routes. |
| keep.04 | a `TypeError` from a missing body key (`req.body.user.username`) | the same expression in the same order, so the 500 carries the same V8 message | Run both sides on the same Node major so the texts match. |
| keep.05 | express, body-parser, passport, express-jwt, slug, crypto code | the same packages at the same versions, from the original's lockfile | The pair is about the data layer; these answer most error requests. |
| keep.06 | a comment delete that starts the delete and answers after the article save | answer after the article save, do not wait for the comment delete | `.then(promise)` ignores a promise; waiting changes when the answer comes. |
