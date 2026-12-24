# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here. List each mapping file below with its
evidence. `rwa pack check` warns about a file with no evidence link, and the pack cannot be
`verified` until every file has one.

| Mapping | What it covers | Evidence |
|---|---|---|
| [concepts.md](concepts.md) | Routes of the original and how the port opens them | the Streaks port, `examples/streaks`, and the original's route hook ([`examples/streaks-expo/original/original.patch`](../../../examples/streaks-expo/original/original.patch)) |
| [measured.md](measured.md) | Layout, accessibility and input differences measured on the iOS simulator | [`proof/PORT-LOG.md`](../proof/PORT-LOG.md), branch runs of `ios-proof.yml` (51522748697 to 51551690251) |
