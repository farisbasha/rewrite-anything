---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/home/home.html
---
# Per unit

- per-unit.01 Read the state's config, controller, template, its components and every service, filter and directive it uses.
- per-unit.02 Copy the template and change only the syntax (`comp.15` to `comp.21`); keep every AngularJS element (`check.04`).
- per-unit.03 Port the logic (what `ng-model` writes, the order of keys in a request, the filters), not only the look.
- per-unit.04 Replace every `$watch`, `$emit` and `$broadcast` with a computed, an event or a watched prop that follows the same source (`comp.10` to `comp.12`).
- per-unit.05 Put each `resolve` in a guard on the same route with the same result: wait, redirect or pass (`routing.03` to `routing.07`).
- per-unit.06 Capture the unit's states and fix one cause per iteration; write each surprise in the port log.
- per-unit.07 Note every rule you used in `MAPPING.md`.
