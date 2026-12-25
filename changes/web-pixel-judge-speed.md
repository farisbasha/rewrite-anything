---
type: fix
---
`rwa web compare --pixel` is many times faster when a port differs over most of the screen (16 to 32 s per state before, about 0.3 s now), with the same numbers and verdicts: the local ink-match regions, diff clusters and dominant colours are counted with typed arrays, and the noise pair of the original is compared once per state instead of twice.
