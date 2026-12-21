---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/features/article/pages/home/home.component.html
---
# Per unit

- per-unit.01 Read the component, its template, its children and every service, pipe and guard it uses.
- per-unit.02 Copy the template and change only the syntax (`comp.07` to `comp.12`); keep the host element of every component (`check.04`).
- per-unit.03 Port the logic (validators, formatters, the order of keys in a request), not only the look.
- per-unit.04 Replace every subscription with a ref, computed or watcher that follows the same sources (`rxjs.05`); never read a stream's value once.
- per-unit.05 Put each guard on the same route with the same result: redirect, cancel or pass (`routing.06`, `routing.07`).
- per-unit.06 Capture the unit's states and fix one cause per iteration; write each surprise in the port log.
- per-unit.07 Note every rule you used in `MAPPING.md`.
