---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/react-boilerplate/react-boilerplate-cra-template/tree/535c85448e4fba15a3099dcd079fabf554050329/src/app/components
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Keep the element tree: same tags (the `as` prop included), same attributes, same order; only `class` changes (`style.01`, `style.09`).
- per-unit.06 Copy every value from the template literal; when it is not on Tailwind's scale use an arbitrary value (`style.02`), never the nearest class.
- per-unit.07 For each nested or component selector, find the element it reaches and put the classes there (`style.05`, `style.06`).
- per-unit.08 Grep the unit for a class name built from a variable; replace it with complete class strings (`style.08`).
