---
when: phase=port|fix, mode=api
level: should
check: review
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Per unit

- per-unit.01 Read the original unit and everything it calls, middleware included.
- per-unit.02 Change only what Express 5 needs; keep every other line and dependency (`deps.01`).
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Write a comment next to each change naming the Express 5 change it answers, so the next reader does not "clean it up".
- per-unit.06 Keep `catchAsync`-style wrappers in the upgrade (`errors.01`); remove them later in their own change, with a proof run.
