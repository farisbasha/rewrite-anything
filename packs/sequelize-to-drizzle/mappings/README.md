# Mappings and their evidence

Every mapping in this pack points at evidence: the sample port, its proof runs, its port log or an upstream source.
The sample: [TonyMckes/conduit-realworld-example-app](https://github.com/TonyMckes/conduit-realworld-example-app) at
5e127d85 (`backend/`, Express 5, Sequelize 6.37, Postgres, MIT) ported to Drizzle ORM 0.45.4 in
[examples/api-sequelize-to-drizzle](../../../examples/api-sequelize-to-drizzle), with its [port log](../proof/PORT-LOG.md).

| Mapping | What it covers | Evidence |
|---|---|---|
| [schema.md](schema.md) | Models and `sync()` to Drizzle tables and a migration: names, types, timestamps, join tables, foreign-key names and actions | [schema.js](../../../examples/api-sequelize-to-drizzle/port/db/schema.js), [0000_init.sql](../../../examples/api-sequelize-to-drizzle/port/drizzle/0000_init.sql), [PORT-LOG entries 3 to 5](../proof/PORT-LOG.md) |
| [queries.md](queries.md) | Includes, excluded attributes, getters without order, the limit subquery, counts, inline WHERE values, `findByPk` | [articles.js (db)](../../../examples/api-sequelize-to-drizzle/port/db/articles.js), [index.js (db)](../../../examples/api-sequelize-to-drizzle/port/db/index.js), [PORT-LOG entries 7 to 9, 12](../proof/PORT-LOG.md), [Sequelize v6 sql-string.js](https://github.com/sequelize/sequelize/blob/v6/src/sql-string.js) |
| [writes.md](writes.md) | create and save, changed attributes, the string check, association adds and removes, timestamps, no transaction | [articles.js (controller)](../../../examples/api-sequelize-to-drizzle/port/controllers/articles.js), [user.js](../../../examples/api-sequelize-to-drizzle/port/controllers/user.js), [PORT-LOG entry 10](../proof/PORT-LOG.md) |
| [errors.md](errors.md) | Drizzle's wrapped errors, Sequelize's "Validation error" | [index.js (db)](../../../examples/api-sequelize-to-drizzle/port/db/index.js), [PORT-LOG entry 6](../proof/PORT-LOG.md), [Sequelize v6 postgres/query.js](https://github.com/sequelize/sequelize/blob/v6/src/dialects/postgres/query.js) |
