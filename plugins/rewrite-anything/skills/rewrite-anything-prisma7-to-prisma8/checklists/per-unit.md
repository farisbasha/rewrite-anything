---
when: phase=port|fix, mode=api
level: should
check: review
evidence: examples/api-prisma7-to-prisma8/port/src/index.ts
---
# Per unit

- per-unit.01 Read the route and every Prisma call it makes, with the arguments it can receive from the request.
- per-unit.02 Rewrite each call with `query.*`; keep the response code (status, error text, the `res.json` shape) as it is.
- per-unit.03 For every value that comes from the request, decide what Prisma 7 did with a wrong type, `undefined`, `NaN`
  or a fraction (`keep.*`), and write the same outcome.
- per-unit.04 Every `update`/`delete` that could miss: check the `null` of `updateFirst`/`deleteFirst` (`query.05`).
- per-unit.05 Run `npx tsc --noEmit`, then the proof for the unit; fix one cause per run.
