---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: examples/api-sequelize-to-drizzle/results/proof-report.v0.json
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 `rwa prove api` passes with the database tables on: rows, schema (columns, indexes, foreign keys) and timestamps.
- done-when.05 The planted defects of `rig/mutants.json` behave as `proof/DEFECTS.md` says.
