---
type: fix
---
Planted defects (web): the `-` a runner writes in an empty failing column is no longer read as a failing result by `score-defects.mjs`, so a defect that fails nothing is "missed" and not "already failing in control".
