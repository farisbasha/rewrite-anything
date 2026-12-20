---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/ember-to-react/proof/PREREG.md
---
# Done when

- done-when.01 Every state in scope passes structure, replica and console checks on a fresh run at both viewports.
- done-when.02 The port loads no Ember, Ember Data, Glimmer or Handlebars code (`npm ls ember-source ember-data @glimmer/component handlebars` is empty).
- done-when.03 The planted defects ran with an unchanged control copy that passes.
- done-when.04 What the check does not cover is written in the proof README.
- done-when.05 The report is saved next to the port.
