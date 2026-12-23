---
type: fix
---
`fastapi-to-axum` example: the proof's PostgreSQL runs with `autovacuum=off`, so table statistics no longer survive a reset and change the plan (and the tag order) of the original's unordered tag query between its own runs; the proof now also replays the 21-article list corpus.
