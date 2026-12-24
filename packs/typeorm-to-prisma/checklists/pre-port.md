---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: examples/api-typeorm-to-prisma/typeorm-vs-prisma.api.json
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 Turn on TypeORM's query log (`logging: true`) and serve the corpus once: the SQL of every repository call
  is the specification of the port (paging queries, `RETURNING` lists, soft-delete conditions, join conditions).
- pre-port.05 Run the proof with the original on both sides first (a scout): no finding and a noise floor of 0. A fixed
  clock must keep the real `Date` (a Proxy, not a subclass) or Mongoose and other libraries that check `Date` break.
- pre-port.06 Compare the schema as data: columns with position, type, precision and default; indexes; constraints;
  extensions of `public`, leaving out TypeORM's `migrations` table and Prisma ORM's `prisma` schema.
