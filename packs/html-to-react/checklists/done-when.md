---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: packs/html-to-react/proof/PREREG.md
---
# Done when

- done-when.01 Every pre-registered state passes structure, replica and the console check at both viewports on a hosted run, at the default thresholds, with no waiver.
- done-when.02 The original's noise pair is measured in the same run and the replica budget comes from it.
- done-when.03 The planted defects ran on a hosted runner with an unchanged control copy that passes, and the run id is cited in `proof/DEFECTS.md`.
- done-when.04 What the check does not cover is written in `proof/README.md` under "Not covered".
