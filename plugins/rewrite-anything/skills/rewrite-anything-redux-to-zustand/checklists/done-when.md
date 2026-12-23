---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/redux-to-zustand/proof/PREREG.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 `grep -rnE "from '(redux|@reduxjs/toolkit|react-redux|redux-saga|redux-injectors|redux-thunk)" src` finds nothing, and none of these packages is in `package.json`.
- done-when.05 States that start two requests, reload the page after a change, or show an error after a list pass: they are where a missing cancellation, a lost storage write or a field a reducer used to reset shows.
