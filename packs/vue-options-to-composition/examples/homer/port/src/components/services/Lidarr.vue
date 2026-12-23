<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Lidarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Lidarr",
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
    fetch(`/api/v1/health?apikey=${props.item.apikey}`).then((health) => {
      warnings.value = health.filter((h) => h.type === "warning").length;
      errors.value = health.filter((h) => h.type === "error").length;
    }),
    fetch(`/api/v1/queue/status?apikey=${props.item.apikey}`).then((queue) => {
      activity.value = queue.totalCount;
    }),
    fetch(`/api/v1/wanted/missing?apikey=${props.item.apikey}`).then(
      (queue) => {
        missing.value = queue.totalRecords;
      },
    ),
  );
}

start({ fetchData });
</script>
