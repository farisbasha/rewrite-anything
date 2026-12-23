---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/mongoose-to-prisma/proof/PORT-LOG.md
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 The original runs on a MongoDB its Mongoose version supports (Mongoose 4 needs 3.4 or older for array pushes); the port's MongoDB is 4.2+ as a replica set.
- pre-port.05 Every model's schema options are listed: casts, `lowercase`/`trim` setters, `required`, `match`, `enum`, `min`/`max`, defaults, plugins (unique-validator), `timestamps`, hooks (`pre('save')`, `pre('validate')`).
- pre-port.06 Every `populate`, `distinct`, `count`, `sort`, `limit` and `skip` call is listed with the route that uses it.
- pre-port.07 Every promise chain without `.catch` is listed: those requests hang in the original.
- pre-port.08 Both sides run the same Node major, so the V8 error texts in 500 bodies are alike.
