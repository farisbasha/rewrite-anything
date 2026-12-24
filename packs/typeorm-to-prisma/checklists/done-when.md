---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: examples/api-typeorm-to-prisma/results/proof-report.v0.json
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 `rwa prove api` (hosted) passes with `failOn: any`, no waiver, noise 0, the schema tables included.
- done-when.05 Every planted defect of `rig/mutants.json` behaves as predicted in a hosted seeded-defects run.
