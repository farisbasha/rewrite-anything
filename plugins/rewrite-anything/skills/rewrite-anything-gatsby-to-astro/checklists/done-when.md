---
when: phase=prove|signoff, mode=app
level: must
check: G18
evidence: packs/gatsby-to-astro/proof/PREREG.md
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 The web proof passes every state on both viewports with the console check, at the noise floor's pixel budget.
- done-when.05 Every old page address still answers, ending in `/` as the original's links did, and an unknown address gets the site's own 404 page with status 404.
