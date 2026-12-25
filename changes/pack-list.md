---
type: feature
---
`rwa pack list`: a short list of the packs (id, mode, status, from -> to), sorted by id. Filters `--status experimental|verified|stable`, `--mode app|api|lib`, `--from <framework-id>`, `--to <framework-id>` (all combine with AND; an empty value is an error). Statuses come from the pulled proof ledger, like `rwa pack catalog`, with the same note on stderr when the copy is missing or old. `--json` prints `{schema: "rewrite-anything/pack-list@0", ledger, packs: [{id, mode, status, from, to}]}`; `from` and `to` are framework ids. Only `packs` is stable: `ledger.pulledAt` and `ageDays` change over time.
