---
when: phase=port|fix, mode=api, area=errors
level: must
check: rwa prove api
evidence: examples/api-sequelize-to-drizzle/port/db/index.js
---
# Database errors

The original's 500 bodies are `error.message`. Sample: `examples/api-sequelize-to-drizzle/port/db/index.js`
(`fromDatabase`) and `port/middleware/errorHandler.js`.

| id | Sequelize | Drizzle port | Why |
|---|---|---|---|
| errors.01 | a Postgres error (`DatabaseError`, `ForeignKeyConstraintError`) | the driver's message, taken from `DrizzleQueryError.cause` | Drizzle 0.44+ wraps it as `Failed query: <sql>\nparams: ...`; seeded defect `drizzle-error-wrapped`. |
| errors.02 | a unique violation (23505) with a `Key (...)=(...)` detail | the message `Validation error` | Sequelize's `UniqueConstraintError` text. |
| errors.03 | translate in one place | at the entry of the error handler, before its `instanceof` checks | Every route reaches it through `next(error)`; the handler's own classes stay as they were. |

Source of the texts: Sequelize v6 `src/dialects/postgres/query.js` (`formatError`) and `src/sql-string.js`
(`escape`), read at the v6 branch.
