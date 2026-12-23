---
when: phase=port|fix, mode=api
level: should
check: review
evidence: examples/api-mongoose-to-prisma/port/models/document.js
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 Every value a request can assign goes through the path's cast and setters before it is stored (documents.01 to documents.05).
- per-unit.06 Every document that becomes an answer is read so that a missing field stays missing (documents.12).
- per-unit.07 Every save runs the validators of all paths, unique checks included, and sets the timestamps the way the original's version did (documents.06 to documents.08).
- per-unit.08 Send a wrong type, a missing body key, a duplicate and a negative `limit` to both sides before you call the unit done.
