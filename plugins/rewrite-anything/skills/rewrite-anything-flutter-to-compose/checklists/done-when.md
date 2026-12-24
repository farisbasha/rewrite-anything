---
when: phase=prove|signoff, mode=app
level: must
check: G18
evidence: packs/flutter-to-compose/proof/PREREG.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
