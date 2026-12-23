<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Prowlarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Prowlarr",
});

const warnings = ref(null);
const errors = ref(null);

const badges = computed(() => {
  return [
    {
      key: "warnings",
      label: "Warning",
      value: warnings.value,
      tone: "warning",
    },
    { key: "errors", label: "Error", value: errors.value, tone: "danger" },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api/v1/health?apikey=${props.item.apikey}`).then((health) => {
      warnings.value = health.filter((h) => h.type === "warning").length;
      errors.value = health.filter((h) => h.type === "error").length;
    }),
  );
}

start({ fetchData });
</script>
