---
when: phase=prove|signoff, mode=app
level: must
check: G18
evidence: examples/minimal-todo-flutter/PREREG.md
---
# Done when

- done-when.01 Every pre-registered screen passes in light and dark, and every judgeable flow checkpoint passes, at the default thresholds, in two runs.
- done-when.02 Every planted defect was run and scored with the rule fixed before the run; misses are reported, not reclassified.
- done-when.03 What the proof does not cover is written down (PREREG "Not covered"), alarms and notifications included.
- done-when.04 The ledger run is made from `main` with the committed original build script, after the bar is met.
