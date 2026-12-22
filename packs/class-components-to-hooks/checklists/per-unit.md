---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/class-components-to-hooks/examples/conduit/port/src/components/
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Port one class per change, leaves first (render-only classes), then the ones with state, then the pages with lifecycles.
- per-unit.06 Keep the JSX of `render()` byte for byte; change only `this.props` to `props`, `this.state.x` to the state variable and `this.handler` to `handler`.
- per-unit.07 Put every hook before the first `return` (`lifecycle.09`).
- per-unit.08 For each `setState`, decide merge (spread the previous state, `state.01`) or a separate variable (`state.03`).
- per-unit.09 For each effect, write in a comment which lifecycle it replaces and why its dependency list is what it is.
- per-unit.10 Keep the original's bugs (an unused `inProgress`, a load with the previous slug); write them in `MAPPING.md`.
