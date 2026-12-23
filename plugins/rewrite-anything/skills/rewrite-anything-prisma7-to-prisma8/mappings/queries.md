---
when: phase=port|fix, mode=api, area=data|query
level: must
check: review
evidence: examples/api-prisma7-to-prisma8/port/src/index.ts
---
# Queries

Each Prisma 7 call becomes a chain on `db.orm.public.<Model>`. Sources: guide step 5.2
(https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql#52-rewrite-each-query), "Coming from Prisma ORM 7"
(https://www.prisma.io/docs/orm/coming-from-prisma-orm-7#queries) and the ORM client reference
(https://www.prisma.io/docs/orm/reference/orm-client). Sample: port log entries 5 to 9.

| id | Prisma ORM 7 | Prisma 8 | Why |
|---|---|---|---|
| query.01 | `findUnique({ where: { id } })` | `whereUnique({ id }).first()` | `whereUnique` takes the primary key or one unique constraint; look other fields up with `where({...}).first()`. |
| query.02 | `create({ data: { ..., posts: { create: list } } })` | `create({ ..., posts: (p) => p.create(list) })`, and leave the callback out when the list is empty or missing | Prisma 7 ignored `create: undefined` and accepted `[]`; Prisma 8 answers an empty nested create with an error (port log 6). |
| query.03 | `author: { connect: { email } }` | look the row up (`User.where({ email }).select('id').first()`), throw when it is missing, then `author: (a) => a.connect({ id })` | Prisma 8's `connect()` takes the primary key only; Prisma 7's missing row was P2025, a 500 here. |
| query.04 | `update({ where, data: { n: { increment: 1 } } })` | `where(...).updateFirst((p, { fns }) => ({ n: fns.add(p.n, 1) }))` | `increment` has no Prisma 8 form; a read followed by a write loses updates under concurrency (the proof cannot see it: planted defect `increment-read-then-write`). |
| query.05 | `update`/`delete` of a missing row throws P2025 | `updateFirst()`/`deleteFirst()` return `null`: check it and throw where the old code relied on the error | Otherwise a route answers 200 `null` where it answered its error or a 500 (planted defects `views-missing-row-unchecked`, `delete-missing-row-unchecked`). |
| query.06 | `where: { a, b: maybeUndefined }`, `take: x \|\| undefined` | required values in `where()`; optional ones in `.with((q) => v !== undefined && q.where(...))`, `.with((q) => n !== undefined && q.limit(n))` | Since rc.30 an `undefined` filter value is refused (`ORM.ARGUMENT_INVALID`) and so is a write without a condition (`ORM.WHERE_MISSING`). |
| query.07 | `{ contains: s }` | `like('%' + s + '%')`, `%`, `_` and `\` left as they are | Prisma 7.0.0 did not escape them (`feed/05`, `feed/06`, `feed/09`); escaping changes the results (planted defect `contains-escaped`). `like` is case-sensitive like `contains`; `ilike` is not (planted defect `contains-as-ilike`). |
| query.08 | `OR: [{ a: { contains } }, { b: { contains } }]` | `where((p, { fns }) => fns.or(p.a.like(x), p.b.like(x)))` | The object `where` form only tests equality. |
| query.09 | `include: { author: true }`, `orderBy: { f: dir }`, `skip`, `take` | `.include('author')`, `.orderBy((p) => p.f.asc())`, `.offset(n)`, `.limit(n)` | One call each; an order built from several keys is an array of callbacks. |
| query.10 | `select: { published: true }` | `.select('published')` | |
| query.11 | P2002 on a unique violation | a `SqlQueryError` with `sqlState === '23505'` | Code that matched P2002 must match the SQL state instead; code that let it reach Express keeps the 500. |

Calibrated: Prisma 7.0.0 and 8.0.1 on PostgreSQL 17.7.
