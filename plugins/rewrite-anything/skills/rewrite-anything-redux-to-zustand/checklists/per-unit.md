---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/redux-to-zustand/proof/PREREG.md
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 One slice at a time: its store with every reducer as an action (`store.01`, `store.02`), then its selectors (`mappings/selectors.md`), then its saga or thunks (`mappings/async.md`), then the components that read it; remove the slice's Redux code last.
- per-unit.06 A selector that returns an object or an array is wrapped in `useShallow` or split into one call per field (`select.02`); a selector that returns a module constant needs nothing (`select.03`).
- per-unit.07 Every async action that replaced a `takeLatest` saga has a latest-wins check after each `await` (`async.01`); a debounce stays (`async.02`).
- per-unit.08 Keep the JSX and the styles of every component; change only the lines that read or write state.
