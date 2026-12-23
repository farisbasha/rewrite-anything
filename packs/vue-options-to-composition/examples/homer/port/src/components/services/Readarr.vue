<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const API = "/api/v1";

defineOptions({ name: "Readarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Readarr",
});

const activity = ref(null);
const missing = ref(null);
const warnings = ref(null);
const errors = ref(null);

const badges = computed(() => {
  return [
    {
      key: "activity",
      label: "Activity",
      value: activity.value,
      tone: "info",
    },
    {
      key: "missing",
      label: "Missing",
      value: missing.value,
      tone: "accent",
      cap: false,
    },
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
    fetch(`${API}/health?apikey=${props.item.apikey}`).then((health) => {
      warnings.value = health.filter((h) => h.type === "warning").length;
      errors.value = health.filter((h) => h.type === "error").length;
    }),
    fetch(`${API}/queue?apikey=${props.item.apikey}`).then((queue) => {
      activity.value = queue.totalRecords;
    }),
    fetch(`${API}/wanted/missing?apikey=${props.item.apikey}`).then(
      (missing_) => {
        missing.value = missing_.totalRecords;
      },
    ),
  );
}

start({ fetchData });
</script>
