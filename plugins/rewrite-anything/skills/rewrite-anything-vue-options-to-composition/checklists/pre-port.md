---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/vue-options-to-composition/proof/PREREG.md
---
# Before the port

- pre-port.01 Read the Vue version in the lockfile: 3.x is needed for `<script setup>` macros as written here (`defineModel` 3.4, props destructure and `useTemplateRef` 3.5); a 2.x original takes `vue2-to-vue3` first.
- pre-port.02 Build the original with its own package manager and lockfile, and keep that toolchain for the port.
- pre-port.03 List every mixin and every component that uses it, with the props, `inject`, hooks and methods it brings (`mixin.*`).
- pre-port.04 List every `ref` attribute whose owner calls a method or reads a field of a child component: each child needs `defineExpose` (`comp.05`).
- pre-port.05 List every watcher with its options (`immediate`, `deep`, `flush`) and every `provide`/`inject` pair with its default.
- pre-port.06 List instance fields that are set outside `data` (`this.x = ...` in hooks): they stay plain variables (`state.04`).
- pre-port.07 Write a flow state for every toggle, search, page and error path a person can reach, and for each one a planted defect could break.
