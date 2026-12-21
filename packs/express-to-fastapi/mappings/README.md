# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, a port log entry, a file of the port or an upstream page.

| Mapping | What it covers | Evidence |
|---|---|---|
| [original.md](original.md) | What the original's Express setup does around each handler, and FastAPI's different default | [the original's source at the pinned commit](https://github.com/TonyMckes/conduit-realworld-example-app/tree/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend) |
| [routing.md](routing.md) | Express's route matching, cors(), the body parser's place, HEAD, ETag, the error handler and the token middleware in front of FastAPI | [the port's Express layer](../../../examples/api-express-to-fastapi/port/app/express.py), [port log](../proof/PORT-LOG.md) entries 5, 6, 9 |
| [runtime.md](runtime.md) | The JavaScript behind the answers in Python: JSON.parse texts, undefined, String(n), Number, parseInt, trim, slugify, the query parser, bcrypt | [unit tests against tables printed by Node](../../../examples/api-express-to-fastapi/port/tests), [port log](../proof/PORT-LOG.md) entry 4 |
| [data.md](data.md) | Sequelize to SQLAlchemy: schema, Core for writes, Sequelize's literals for the rest, `%` and psycopg, errors, no transaction, the clock | [db.py](../../../examples/api-express-to-fastapi/port/app/db.py), [port log](../proof/PORT-LOG.md) entry 8 |
