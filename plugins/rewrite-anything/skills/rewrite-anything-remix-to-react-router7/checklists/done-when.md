---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/remix-to-react-router7/proof/PREREG.md
---
# Done when

- done-when.01 Every state of the flow passes structure, replica at the original's noise floor and the console check, at both viewports, on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 The states rendered on the server (`pageChecks.withoutJavaScript`) pass with JavaScript off: a loader that runs only in the browser fails them.
- done-when.05 Every action that answers an error (a 400 with `errors`), every redirect (after a sign-in, a save, a delete, a logout) and every thrown 404 is reached by a state of the flow.
