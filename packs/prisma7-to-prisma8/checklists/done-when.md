---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: examples/api-prisma7-to-prisma8/results/proof-report.v0.json
---
# Done when

- done-when.01 Every request, probe and database table of the proof passes on a fresh run, with no waiver.
- done-when.02 The database schema table (columns, indexes, constraints) matches: the signed database kept the Prisma 7
  schema, and `db migrate` planned nothing.
- done-when.03 No file imports `@prisma/client` or the generated client, `@prisma/client` and `@prisma/adapter-pg` are
  uninstalled, and `npx tsc --noEmit` passes.
- done-when.04 The planted defects ran, and the report, board and "Not covered" list are saved next to the port.
