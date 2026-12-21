---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: ../proof/README.md
---
# Done when

- done-when.01 Every state of the flow passes structure, pixels and console at both viewports on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 The planted defects of the pre-registration ran, each caught or missed with its reason.
- done-when.05 The port's dependencies have no known vulnerability (`npm audit`), and `v-html` content is escaped or sanitised (`http.05`).
