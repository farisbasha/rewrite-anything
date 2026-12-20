---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/react-to-svelte/proof/PREREG.md
---
# Per unit

- per-unit.01 Read the original component and everything it renders and calls.
- per-unit.02 Port the logic (formatters, derived values, guards, the odd parts of a service call), not only the markup.
- per-unit.03 For each `useEffect`, read its dependency list and check that the `$effect` reads the same values synchronously (`state.04`).
- per-unit.04 Keep every class string, text and whitespace of the JSX, `{" "}` included (`tpl.03`, `tpl.05`).
- per-unit.05 Run the check for this unit and fix one cause per iteration.
- per-unit.06 Note every rule you used in `MAPPING.md`.
