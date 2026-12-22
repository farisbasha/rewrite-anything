---
type: fix
---
Eval scorer `original-unchanged` now counts the same files as gate G13: an original at the root (`original.dirs:
["."]`) is checked (before, no edit there was ever caught), and a port folder inside an original folder, rwa's own
root files and skipped folders no longer count as edits of the original.
