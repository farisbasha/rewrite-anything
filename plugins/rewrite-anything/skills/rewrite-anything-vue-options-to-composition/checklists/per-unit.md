---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/vue-options-to-composition/proof/PREREG.md
---
# Per unit

- per-unit.01 Port one component per commit; keep its `<template>` and `<style>` byte for byte and change only the script block.
- per-unit.02 Keep the order of statements from `data` and `created` in the setup code, after the composables of its mixins (`mixin.04`).
- per-unit.03 Search the new script for every name that was a `data` field or `computed`: each read and write in the script has `.value`.
- per-unit.04 Search the parent templates for `ref=` on this component and expose what they call (`comp.05`).
- per-unit.05 Note every rule you used in `MAPPING.md`.
- per-unit.06 List the names the template reads that came from a mixin (`serverError`, `reachabilityStatus()`, `isValueShown()`) and destructure each from the composable: a missing one renders as `undefined`, with only a dev warning ("accessed during render but is not defined").
