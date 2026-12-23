---
type: fix
---
Planted defects (web): `score-defects.mjs` reads a `build-fail` cell (cra-to-vite's runner) as an error, not as a failing-results column, and skips a header line, so by default it scores cra-to-vite's table by its check verdicts (5 caught, 6 missed, 4 errors on run 51359313994) instead of 1 caught.
