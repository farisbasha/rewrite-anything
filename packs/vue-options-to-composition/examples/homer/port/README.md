# The port: Homer with every component in `<script setup>`

Only the files the port wrote are here. `../build-port.sh` checks out Homer at the pinned commit, deletes `src/mixins/` and every
`.vue` file of it, copies `src/` from this folder over it and builds with Homer's own lockfile. Templates and styles are Homer's, byte
for byte; JavaScript stays JavaScript.

- `src/composables/useService.js`: the `service` mixin (props `item` and `proxy` declared by each card, `inject('config')`, the
  helpers, the update scheduler) as a composable used in two steps, `useService(props)` then `start({ fetchData })`.
- `src/composables/useTheme.js`: the `theme` mixin.
- `src/App.vue` and `src/components/*.vue`: the application shell, with `provide`, a template ref the parent calls
  (`defineExpose` in `ConnectivityChecker`), watchers with `immediate`, emits.
- `src/components/services/*.vue`: the 69 smart cards, `Generic` and `_error`.

Homer is Apache-2.0 (`LICENSE` at the pinned commit): every file here is a modified copy of the file of the same path in Homer at
d63fb61a15cd9b779bb53023138147ee187fc59f, changed in its `<script>` block only, plus the two new composables derived from
`src/mixins/`.
