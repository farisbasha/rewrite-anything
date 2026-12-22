---
type: fix
---
Gate G13 (original unchanged): when the plan puts the port folder inside a single-folder original (for example
`original.dirs: ["."]` and `port.dir: "port"`), the port's files are no longer counted as changes to the original.
Only a port folder strictly inside an original folder is left out; any other edit to the original still gives
`original-changed`, and a port at the root of the original or outside it changes nothing.
