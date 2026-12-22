---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: packs/django-to-nestjs/proof/PREREG.md
---
# Done when

- done-when.01 Every item of `rwa prove api` passes on a fresh run with the probes and a noise run.
- done-when.02 The planted defects are run and `proof/DEFECTS.md` says caught or missed for each.
- done-when.03 The report, board and findings are saved in the proof folder's `results/`.
- done-when.04 What the check does not cover is listed under "Not covered" in `proof/README.md`.
