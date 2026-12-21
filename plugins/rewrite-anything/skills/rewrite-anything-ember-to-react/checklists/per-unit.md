---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/ember-to-react/proof/PREREG.md
---
# Per unit

- per-unit.01 Read the route, its controller, its template and every component, helper and service they use.
- per-unit.02 Port the hooks into the loader in the order Ember runs them, redirects and errors included.
- per-unit.03 Port the logic (sorting, filtering, ids, version strings), not only the look.
- per-unit.04 Run the check for this unit and fix one cause per iteration.
- per-unit.05 Note every rule you used in `MAPPING.md`.
