---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://reactrouter.com/upgrading/remix
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Port in the guide's order: build (`build.*`), then dependencies and imports (`imports.*`), `routes.ts` (`routes.01`), the config, the entry files (`entry.*`), then each route module's data calls (`data.*`).
- per-unit.06 In a route module, change only what a rule names: the import source, `json(` to an object or `data(`, the types. Keep the JSX, class names and texts byte for byte.
- per-unit.07 Every `json(x, { status })` and `throw new Response(..., { status })` keeps its status (`data.02`, `data.03`); write the status of each in `MAPPING.md`.
- per-unit.08 After the last unit, `grep -rn "@remix-run" app package.json` is empty and `rwa detect` no longer reports Remix.
