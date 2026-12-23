---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/styled-components-to-tailwind/proof/PREREG.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 No file imports `styled-components`, and it is gone from package.json (`grep -r "styled-components" src package.json` prints nothing).
- done-when.05 Every theme of the original is a captured state in the flow, and each passes.
