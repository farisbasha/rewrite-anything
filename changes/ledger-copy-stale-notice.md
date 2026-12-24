---
type: feature
---
`rwa pack catalog`, `rwa pack check` and `rwa wanted` say on stderr when the local ledger copy (`./proofs`) is missing,
more than a day old or older than a pack in the checkout ("ledger copy is 3 days old (pulled 2026-12-21): run
`rwa ledger pull`"), instead of silently counting from an old copy. `rwa pack catalog --json` and `rwa pack check --json`
add a `ledger` field (`source`, `pulledAt`, `ageDays`, `commit`, `stale`, `notice`).
