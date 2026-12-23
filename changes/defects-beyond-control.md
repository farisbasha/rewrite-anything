---
type: change
---
Planted defects: a defect counts as caught only through findings the control run (the unchanged port) does not have. With a dirty control, a defect that fails only where the control fails is reported as "already failing in control" and not counted as caught (API `mutants.mjs` and `defects-md.mjs`, web `score-defects.mjs` and `defects-md.py`).
