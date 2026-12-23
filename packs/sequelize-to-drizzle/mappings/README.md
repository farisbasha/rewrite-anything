# Mappings and their evidence

Every mapping in this pack points at evidence: the sample port in `examples/api-sequelize-to-drizzle/port/` and the
hosted proof runs listed in `proof/README.md`.

| Mapping | What it covers | Evidence |
|---|---|---|
| [schema.md](schema.md) | models and `sync()` to a Drizzle schema and a migration | `port/db/schema.js`, `port/drizzle/0000_init.sql`, the schema tables of the proof |
| [queries.md](queries.md) | includes, getters, order, limits, counts, WHERE values | `port/db/articles.js`, `port/db/index.js`, `port/controllers/*.js` |
| [writes.md](writes.md) | create, save, association adds and removes, timestamps, no transactions | `port/controllers/*.js`, the database and timestamp tables of the proof |
| [errors.md](errors.md) | Postgres errors in 500 bodies | `port/db/index.js`, `port/middleware/errorHandler.js` |
