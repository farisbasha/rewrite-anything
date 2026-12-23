---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: examples/api-sequelize-to-drizzle/sequelize-vs-drizzle.api.json
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 List every model, its table name, attributes, `timestamps`, `paranoid`, `underscored`, scopes and hooks, and every association with its `foreignKey`, `as`, `through` and `onDelete`; a hook, scope or paranoid model needs a rule of its own (this pack's sample has none).
- pre-port.05 Dump the original's schema after `sync()` (`pg_dump --schema-only`, or the three schema queries of the sample config) before writing the Drizzle schema.
- pre-port.06 Log the original's SQL (`logging: console.log`) for every route the corpus reaches: the include shapes, the missing ORDER BYs and the inline literals are the specification.
- pre-port.07 Compare the database too: the sample config's logical tables (rows, schema, foreign keys, timestamps) catch what answers do not show.
