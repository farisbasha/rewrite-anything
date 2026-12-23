---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: examples/api-mongoose-to-prisma/README.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 `rwa prove api` passes with the probes and a noise run, no waiver.
- done-when.05 The README says that stored documents are not compared (no MongoDB database adapter yet).
