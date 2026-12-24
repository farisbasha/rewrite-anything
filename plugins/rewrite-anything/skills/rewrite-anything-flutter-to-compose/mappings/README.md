# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here. List each mapping file below with its
evidence. `rwa pack check` warns about a file with no evidence link, and the pack cannot be
`verified` until every file has one.

| Mapping | What it covers | Evidence |
|---|---|---|
| [concepts.md](concepts.md) | Routes of the original and how the port opens them | the Streaks port, `examples/streaks`, and the original's route hook ([`examples/streaks-expo/original/original.patch`](../../../examples/streaks-expo/original/original.patch)) |
| [measured.md](measured.md) | Layout, text, accessibility, input and chip rules measured on the emulator | [`proof/PORT-LOG.md`](../proof/PORT-LOG.md) and the branch runs it names |
