---
type: fix
---
Gate G13 no longer reports `original-changed` in a single-folder original when the judge config
(`rewrite-anything.api.json`, `.config.json` or `.flow.json` at the root) is written after `rwa start --check`; the
judge lock (G14) covers that file. A migration whose G3 was recorded with the config already present re-runs
`rwa start --check` once.
