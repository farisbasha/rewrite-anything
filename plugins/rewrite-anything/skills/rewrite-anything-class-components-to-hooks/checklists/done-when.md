---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/class-components-to-hooks/proof/README.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 `grep -rnE "extends (React\.)?(Pure)?Component" src` lists only the classes `pre-port.07` kept.
- done-when.05 Every state that submits a form, signs in or navigates between two pages of the same store slice passes; the settled page is what the proof compares, so those are where a wrong effect order or dependency list shows.
