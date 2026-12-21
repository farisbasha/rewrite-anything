---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: packs/express-to-fastapi/proof/PREREG.md
---
# Done when

- done-when.01 `rwa prove api` on a fresh container run reports verdict `pass` with the noise floor measured.
- done-when.02 The only waiver is `corpus-cascade-both-sides`; nothing else is waived or normalised for the port.
- done-when.03 `node scripts/api-proof/mutants.mjs examples/api-express-to-fastapi` gives a clean baseline and every defect as its table expects.
- done-when.04 `proof/README.md` lists what the proof does not cover.
- done-when.05 The hosted workflow reproduces the verdict from a commit on `main`.
