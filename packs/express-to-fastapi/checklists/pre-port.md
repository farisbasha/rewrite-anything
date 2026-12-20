---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/express-to-fastapi/proof/PREREG.md
---
# Before the port

- pre-port.01 The original builds from a pinned commit in a container with its own database and answers the corpus.
- pre-port.02 You have the schema the original's ORM created at start and the statements it sent in one run.
- pre-port.03 You know the middleware order: CORS, body parser, routers, the catch-all, the error handler.
- pre-port.04 You listed the error texts the original answers with: JavaScript TypeErrors, `JSON.parse`, the ORM, the database, jsonwebtoken, bcrypt.
- pre-port.05 If another proof of the same original exists, its requests are imported (`examples/adapters/config-requests`), not copied.
