<template>
  <Generic
    :item="item"
    :title="error.message"
    subtitle="Failed to load component"
    class="component-error"
  >
    <template #aside>⚠️</template>
  </Generic>
</template>

<script setup>
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Error" });

const props = defineProps({
  item: Object,
  proxy: Object,
  error: Object,
});

const { start } = useService(props, { name: "Error" });
start();
</script>
