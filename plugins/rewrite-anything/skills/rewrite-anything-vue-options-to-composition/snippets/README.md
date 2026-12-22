# Snippets

The capture and compare loop is the same as in [vue-to-react](../../vue-to-react/SKILL.md). The proof's whole flow is
[examples/homer/flow.json](../examples/homer/flow.json).

A mixin with props, an injection, a hook and a method the component supplies, as a composable (`mixin.01` to `mixin.06`). The
component calls it first in `<script setup>`, after declaring the mixin's props itself:

```js
// composables/useService.js
import { computed, inject, onBeforeMount, onBeforeUnmount, ref } from 'vue';
import updateScheduler from '@/utils/updateScheduler.js';

export function useService(props, { fetchData, autoUpdate = true } = {}) {
  const config = inject('config', () => ({}), true); // inject.03: the Options API default was a factory
  const globalConfig = computed(() => config() || {});
  const serverError = ref(null);
  let endpoint = props.item.endpoint || props.item.url; // state.04: never reactive in the original
  if (endpoint?.endsWith('/')) endpoint = endpoint.slice(0, -1);
  const key = {}; // mixin.06: one stable key instead of `this`
  if (typeof fetchData === 'function') fetchData(); // the mixin's created ran before the card's
  onBeforeMount(() => {
    const interval = updateInterval(props.item, globalConfig.value); // the mixin's getUpdateInterval, moved as it is
    if (autoUpdate !== false && typeof fetchData === 'function' && interval > 0) updateScheduler.register(key, interval, fetchData);
  });
  onBeforeUnmount(() => updateScheduler.unregister(key));
  return { globalConfig, serverError, endpoint: () => endpoint };
}
```

A child a parent calls through a ref (`comp.05`):

```vue
<script setup>
function checkOffline() { /* ... */ }
defineExpose({ checkOffline });
</script>
```

This is a shape to copy, not the port of the application: `updateInterval`, the order of `created` code and what the composable
returns come from the original's own mixin (`life.04`, `mixin.04`).
