---
when: phase=port|fix, mode=api
level: should
check: review
evidence: packs/django-to-nestjs/proof/PREREG.md
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (validators, model methods, derived values), not only the response shape.
- per-unit.03 Declare the route on its controller in the original's definition order; the handler returns the view's answer with its own status.
- per-unit.04 Run the check for this unit and fix one cause per iteration.
- per-unit.05 Note every rule you used in `MAPPING.md`.
