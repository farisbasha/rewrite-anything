---
when: phase=port|fix, mode=api, area=data
level: must
check: review
evidence: examples/api-fastapi-to-axum/port/src/db.rs
---
# asyncpg, aiosql and PyPika in sqlx

| id | The original | Rust | Why |
|---|---|---|---|
| data.01 | The statements are the aiosql files of `app/db/queries/sql/`, with `:name` turned into `$1..` by first appearance; the article filter is PyPika 0.48's text (columns qualified once a join is added, joins in tag, author, favorited order) | send the same texts with `sqlx_core::query`; generate the filter text the PyPika way | Unordered lists come back in the plan's order, which follows the text. |
| data.02 | asyncpg binds ids as `integer` and limit and offset as `bigint`; a value out of range raises (500) | bind `i32` and `i64` | `comment_id` beyond 2^31-1 is a 500. |
| data.03 | `_get_article_from_db_record` reads the author's profile (and following), the tags, the favorites count, then favorited | the same reads in the same order | The trigger and counts depend on what ran. |
| data.04 | One migration creates the tables, unique indexes and an `updated_at` trigger on users, articles and commentaries | create the same DDL when `users` is missing | `updated_at` moves on every update in the original. |
| data.05 | `update-article` with a slug that exists already: the unique index raises (500); `articlesCount` is the page length; the feed is `ORDER BY a.created_at` | keep the 500, count the page, keep the order | `edges/feed-08`. |
| data.06 | asyncpg's pool hands out its connections last-in first-out, so sequential requests share one connection | one pooled connection | Prepared statements and plans stay the same. |
| data.07 | Unordered lists follow PostgreSQL's plan, which changes once a table has statistics or a connection has run a statement often | compare a port with an original that starts as fresh as the port: restart both sides, not only the port, between proof runs, and run the proof's PostgreSQL with `autovacuum=off` so no statistics are written during a run and none survive a `TRUNCATE` reset | The first planted-defect run reported tag orders that no defect caused (PORT-LOG entry 11); with 21 more articles the original's noise run did (entry 12, issue 937). |

Calibrated: asyncpg 0.26, aiosql 6.2, PyPika 0.48.9, sqlx-postgres 0.8.6, PostgreSQL 17.
