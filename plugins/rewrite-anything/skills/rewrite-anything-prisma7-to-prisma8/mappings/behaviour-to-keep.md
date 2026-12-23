---
when: phase=port|fix, mode=api, area=data|validation
level: must
check: G18
evidence: examples/api-prisma7-to-prisma8/results/proof-report.v0.json
---
# What Prisma ORM 7 did that Prisma 8 does not

Prisma 7's client checked and shaped every argument before it sent a query. Prisma 8 sends values to PostgreSQL and
lets it answer. Where the application relied on the old checks, write them out. Each row was measured by running the
original Prisma 7.0.0 application with the proof's corpus (port log 5 to 9).

| id | Prisma ORM 7 | Prisma 8 | Why |
|---|---|---|---|
| keep.01 | a number for a `String` field (`email: 12345`) is a validation error, nothing written | PostgreSQL casts it and stores `"12345"` | Check the type in the route (`users/11`, `posts/07`); otherwise the port answers 200 where the original answered 500. |
| keep.02 | `Number('abc')` (NaN) for an `Int` filter is sent as `null`: `findMany` finds nothing, `findUnique` fails | PostgreSQL refuses `NaN` for `int4`: every query fails | Map NaN to `null` for list filters and to an error for unique reads (`drafts/06`, `posts/11`). |
| keep.03 | a fraction for an `Int` argument is cut to an integer (`/post/1.5` reads post 1, `take=1.5` takes 1) | PostgreSQL refuses `1.5` for `int4` | `Math.trunc` before the query (`posts/13`, `feed/16`). |
| keep.04 | `take`/`skip` without `orderBy` order by the primary key | no order unless you give one | Add `id` ascending when the query paginates; leave unpaginated lists unordered, as the original did (`feed/10` to `feed/12`). |
| keep.05 | a negative `take` reads from the end: order reversed, limited, then reversed back | `limit()` takes a count | Reverse the order (and `id`), limit to the absolute value, reverse the rows (`feed/14`). |
| keep.06 | an `orderBy` value other than `asc`/`desc` (including empty) is a validation error | the callback form has no such value | Check it in the route (`feed/20`, `feed/21`). |

Calibrated: Prisma 7.0.0, Express 5.1.0, PostgreSQL 17.7.
