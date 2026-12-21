---
when: phase=port|fix, mode=api, area=data
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/store.py
---
# MyBatis and the Flyway schema with SQLAlchemy 2 Core

The original's DDL is kept as it is (`port/app/schema.sql`). Writes use SQLAlchemy Core's `insert`, `update` and
`delete` on `Table` definitions; reads keep the mapper's SQL as `text()` so its joins, `limit` and missing `order by`
stay visible. No ORM: a mapped class would add identity-map caching and lazy loads the mapper does not have.

| id | MyBatis in the original | SQLAlchemy port | Why |
|---|---|---|---|
| data.01 | an empty `<foreach collection="ids">` renders `in ()`, which SQLite refuses: a 500 | `in_list` raises before the query runs | SQLAlchemy 2.1 renders an empty expanding `IN` as `IN (SELECT 1 FROM (SELECT 1) WHERE 1!=1)` and returns no rows (the feed of a user whose followed authors have no article in the page: `flow/42`, defect `empty-in-list-false`). |
| data.02 | `UserMapper.update`'s `<set>` keeps a column only when its value is not `""`; `<where>` drops a leading `AND` | the same branches written out; an empty `<set>` raises (the original's SQL would be invalid) | `PUT /user` with only empty strings keeps the old values (`flow/50`); the user always has a username and an email, so the empty `<set>` is not reached in this application. |
| data.03 | `selectFeed` has no `order by`; `limit #{offset}, #{limit}` counts joined rows (one per tag), not articles | the mapper's text, `limit :offset, :limit` | SQLite answers the same order for the same plan; an `order_by` would differ on the feed. |
| data.04 | `ArticleMapper.update` writes title, slug, description and body only; `updated_at` stays as created | `update(articles).values(...)` without `updated_at` | Invisible to this corpus (defect `updated-at-written`): timestamps are masked. |
| data.05 | times as epoch milliseconds in INTEGER columns; comments answer `updatedAt` = `createdAt` | `now_ms()`, written as int | The judge compares the logical tables; a `DateTime` column type would store text. |
| data.06 | single-article reads skip `favoritesCount` for an anonymous reader (0); list reads count for all | `_fill_one` returns before counting when there is no user | `GET /articles/{slug}` anonymously (defect `anonymous-favorites-count`). |
| data.07 | one transaction per service call, committed before the answer is written | `engine.begin()` around each step, the answer built after the commit | The judge reads the SQLite file right after each answer. |

Calibrated: SQLAlchemy 2.1.10 with Python's sqlite3, against MyBatis 3.5 with sqlite-jdbc.
