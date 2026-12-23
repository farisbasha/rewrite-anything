<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "WUD" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "WUD",
});

const running = ref(null);
const update = ref(null);

const badges = computed(() => {
  return [
    {
      key: "running",
      label: "Running",
      value: running.value,
      tone: "success",
      cap: false,
    },
    { key: "update", label: "Update", value: update.value, tone: "warning" },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api/containers`).then((containers) => {
      running.value = containers.length;
      update.value = containers.filter(
        (container) => container.updateAvailable,
      ).length;
    }),
  );
}

start({ fetchData });
</script>
