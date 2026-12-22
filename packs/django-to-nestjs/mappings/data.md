---
when: phase=scaffold|port|fix, mode=api, area=data|query
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/api/data.ts
---
# Django's data layer on node-postgres

| id | Django | NestJS (node-postgres) | Why |
|---|---|---|---|
| data.01 | the schema belongs to Django's migrations | create the exact DDL of `migrate` (tables, constraint and index names from Django's `names_digest`) at start, before listening, skipped when the tables exist | `synchronize` in TypeORM or a Prisma schema would own the tables and add their own conventions. |
| data.02 | counts are Python ints | set an int8 parser once (`types.setTypeParser(20, Number)`) or wrap every `COUNT(*)` with `Number(...)` | node-postgres returns `bigint` (`count(*)`) as a string, so `favoritesCount` would be `"1"`. Planted defect `count-as-string`. |
| data.03 | `tagList` is always a list, sorted by code point (`sorted()` in the output schema) | `[]` for no tags; sort with a code-point compare | An undefined property is dropped by the JSON writer; `localeCompare` sorts differently. Planted defect `tag-list-undefined`. |
| data.04 | `profile.followers.add(request.user)`: `accounts_user_followers.from_user_id` is the followed user | insert `(from_user_id, to_user_id) = (profile, follower)` | Backwards, every follow and the feed are inverted. Planted defect `follow-direction-reversed`. |
| data.05 | a deleted comment keeps its row with `deleted_at` set (the proof folder's fixture patch) | `UPDATE ... SET deleted_at` and filter `deleted_at IS NULL` in every read | Planted defect `comment-hard-delete`. |
| data.06 | `QuerySet.__getitem__`: a negative `offset` or `limit` is an unhandled error (500); an empty slice runs no list query | check the window before the query and throw to the 500 page | Clamping to 0 answers 200. |
| data.07 | `Article.save` recomputes the slug on every save, adding `-<8 hex>` when another article has it | port `save()` with its query, not a unique index retry | The slug is part of every later URL. |
| data.08 | many-to-many `add`/`set` insert in the order of a CPython `set` of ids | simulate the set's iteration order for the inserted rows | It decides the serial ids of the `articles_article_tags` rows the judge compares. |
| data.09 | `DjangoJSONEncoder` times: ISO 8601, microseconds cut to milliseconds, `Z`; no fraction when the microsecond is 0 | keep microseconds from PostgreSQL (`timestamptz` text, session time zone UTC) and format by hand | `Date.toISOString()` always writes three digits and loses microseconds. Planted defect `iso-always-millis` (missed by this corpus). |
| data.10 | every write is autocommit except the article insert with its tag links (`transaction.atomic`); tags are created before it | one client and `BEGIN`/`COMMIT` only around that insert | Rows after a failed insert are compared. |

Read at the tags: Django 5.2.1 `django/db/models/query.py`, `django/db/models/fields/related_descriptors.py`,
`django/core/serializers/json.py`; node-postgres 8.23 type parsers.
