<template>
  <Generic :item="item" :status="status">
    <template v-if="metrics.length" #subtitle>
      <span
        v-for="(metric, index) in metrics"
        :key="metric.key"
        :title="metric.label"
      >
        <span v-if="index" class="mx-1"> | </span>
        <i :class="metric.icon"></i> {{ displayPercent(metric.value, 0) }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

const SYSTEM_STATUS = {
  up: { state: "online", label: "online" },
  down: { state: "offline", label: "offline" },
  paused: { state: "warning", label: "paused" },
  pending: { state: "busy", label: "pending" },
};

const METRICS = [
  {
    key: "cpu",
    field: "cpu",
    label: "CPU Usage",
    icon: "fa-solid fa-microchip",
  },
  { key: "mem", field: "mp", label: "RAM Usage", icon: "fa-solid fa-memory" },
  {
    key: "disk",
    field: "dp",
    label: "Disk Usage",
    icon: "fa-solid fa-hard-drive",
  },
];

defineOptions({ name: "Beszel" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, isValueShown, start } =
  useService(props, { name: "Beszel" });

const system = ref(null);

const status = computed(() => {
  if (serverError.value || !system.value) {
    return reachabilityStatus();
  }
  return (
    SYSTEM_STATUS[system.value.status] ?? {
      state: "unknown",
      label: system.value.status || "unknown",
    }
  );
});
const metrics = computed(() => {
  if (serverError.value || system.value?.status !== "up") {
    return [];
  }
  const info = system.value.info ?? {};
  return METRICS.filter(
    ({ key, field }) => isValueShown(key) && typeof info[field] === "number",
  ).map((metric) => ({ ...metric, value: Math.round(info[metric.field]) }));
});

function fetchData() {
  const headers = props.item.api_token
    ? { Authorization: `Bearer ${props.item.api_token}` }
    : {};
  const params = new URLSearchParams({
    sort: "name",
    perPage: "1000",
    skipTotal: "1",
    fields: "id,name,status,info",
  });
  const wanted = props.item.system ? String(props.item.system) : null;

  return load(
    fetch(`/api/collections/systems/records?${params}`, {
      headers,
    }).then((response) => {
      const items = response.items ?? [];
      const found = wanted
        ? items.find((s) => s.name === wanted || s.id === wanted)
        : items[0];
      if (!found) {
        throw new Error(
          props.item.system
            ? `Beszel system "${props.item.system}" not found, or not visible with this api_token`
            : "No Beszel system visible with this api_token",
        );
      }
      system.value = found;
    }),
  );
}

start({ fetchData });
</script>
