---
when: phase=port|fix, mode=api
level: should
check: review
evidence: examples/api-sequelize-to-drizzle/port/controllers/articles.js
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Keep the controller's statement order: which lookup comes first decides which error a bad request gets and what is already written when it fails.
- per-unit.06 Replace each association call (`getX`, `hasX`, `countX`, `addX`, `removeX`, `setX`) with the query Sequelize sent for it (`writes.md`, `queries.md`).
- per-unit.07 Replace each `toJSON()` override with a function that drops the same keys.
- per-unit.08 Use the query builder; reach for `sql` only where the SQL shape decides the answer, and say where in the port log.
