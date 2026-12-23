---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: examples/api-prisma7-to-prisma8/rig/rig.sh
---
# Before the port

- pre-port.01 The original builds and runs on this machine, on Node 22.18 or newer (Prisma 8's floor), against a
  database its own Prisma 7 CLI migrated and seeded.
- pre-port.02 The database is PostgreSQL. On MySQL, MariaDB, SQLite or MongoDB Prisma 8 is Early Access (8.0.1 release
  notes): say so and pin exact versions with a tilde, or wait.
- pre-port.03 List what the application uses from the "Not available" list of "Coming from Prisma ORM 7": `$extends`,
  read replicas, `$queryRawUnsafe` with SQL built at run time, `mode: 'insensitive'`, list filters, nested `upsert`,
  `omit`. Each one is a rewrite of its own; a large share of them is a reason to pick another order of work.
- pre-port.04 Run the original with every failing input you can think of (wrong types, `NaN` ids, fractions, negative
  `take`, unknown `orderBy`, `%` and `_` in searches) and write down each answer: Prisma 7 decided many of them, and
  Prisma 8 does not (`keep.*`).
- pre-port.05 Know every existing database the port will meet and whether its tables still match `schema.prisma`: each gets `prisma db sign` once (`setup.04`).
