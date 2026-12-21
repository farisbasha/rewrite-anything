---
when: phase=scaffold|port|fix, mode=api, area=data
level: should
check: review
evidence: examples/api-express-to-fastapi/port/app/db.py
---
# Sequelize to SQLAlchemy

SQLAlchemy 2 on psycopg 3, the same Postgres as the original. Two kinds of statements, chosen by what the answers
depend on.

| id | Sequelize 6 on Postgres | SQLAlchemy port | Why | Seen in |
|---|---|---|---|---|
| data.01 | `sequelize.sync()` creates the schema at start | declarative models with the same tables, types (`varchar(255)`, `text`, `timestamptz`), composite keys and `ON UPDATE CASCADE` / `ON DELETE` actions; `create_all` at start | The logical tables are read with one SQL per table on both sides; Postgres names keys and sequences the same way. | `pg_dump -s` of both databases identical (port log entry 13) |
| data.02 | writes and lookups by id | SQLAlchemy Core: `insert(...).returning(...)`, `update`, `delete`, `select(func.count())` | Their SQL text shows in no answer. | every write |
| data.03 | a `where` with a request value is inlined as a literal (`'x'`, `12345`, `true`, `IS NULL`, `IN (...)`) | `where_eq` renders the same literal and the statement goes through `exec_driver_sql` | `true` becomes "operator does not exist: character varying = boolean", a Postgres text the original answers; a bound parameter would be typed by the driver instead. | `edge/09`; probes `field-wrong-type` |
| data.04 | `LIMIT` and `OFFSET` written as JS number literals, `NaN` included | the same text from `number_string` | `LIMIT NaN` is "column \"nan\" does not exist". | probes `pagination-*` |
| data.05 | lists, counts and tag lists without `ORDER BY` | the statement text the original sends | The row order and `articlesCount` (one per joined tag) come from the statement. | defect `count-distinct` |
| data.06 | `exec_driver_sql` with a statement that contains `%` | double every `%` | psycopg reads `%b` as a placeholder even without parameters: `'a%b'` became `'a$1'`. | port log entry 8 |
| data.07 | node-pg sends a Postgres error's `message` | `e.orig.diag.message_primary` | `str(e)` of a SQLAlchemy error adds the statement and a link. | collection `comments/06` |
| data.08 | no transaction: create, then the tag loop, then `setAuthor` | `isolation_level="AUTOCOMMIT"` | A failing tag loop keeps an article without an author; later lists answer 500. | `flow/11`; defect `tag-list-missing-is-empty` |
| data.09 | `Model.create` answers the values Postgres returns, `save` the values as set | `RETURNING` on create only | `description: 4` is `"4"` after create and `4` after update. | `edge/22`, `edge/37` |
| data.10 | rows written milliseconds apart | a millisecond clock that never repeats | Two equal `createdAt` sort either way under `ORDER BY "createdAt" DESC`. Carried from `express-to-go` port log entry 10 (measured there); not observed failing here. | `express-to-go` entry 10 |

Calibrated: Sequelize 6.37.8, pg 8.20 against SQLAlchemy 2.1, psycopg 3.3, Postgres 17.
