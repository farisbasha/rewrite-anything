<template>
  <Generic :item="item" :subtitle="alerts" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

const AlertsStatus = Object.freeze({
  firing: "firing",
  pending: "pending",
  inactive: "inactive",
});

const ALERT_STATE = {
  firing: "offline",
  pending: "warning",
  inactive: "online",
};

defineOptions({ name: "Prometheus" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Prometheus" },
);

const api = ref({
  status: "",
  count: 0,
  alerts: {
    firing: 0,
    inactive: 0,
    pending: 0,
  },
});

const alerts = computed(() => {
  if (serverError.value !== false) {
    return null;
  }
  return displayCount(count.value, `${level.value} alert`);
});
const count = computed(() => {
  return countFiring() || countPending() || countInactive() || 0;
});
const level = computed(() => {
  if (countFiring()) {
    return AlertsStatus.firing;
  } else if (countPending()) {
    return AlertsStatus.pending;
  }
  return AlertsStatus.inactive;
});
const status = computed(() => {
  if (serverError.value !== false) {
    return reachabilityStatus();
  }
  return api.value && { state: ALERT_STATE[level.value], label: count.value };
});

function fetchData() {
  return load(
    fetch("api/v1/alerts").then((a) => {
      api.value = a;
    }),
  );
}

function countFiring() {
  if (api.value) {
    return api.value.data?.alerts?.filter(
      (alert) => alert.state === AlertsStatus.firing,
    ).length;
  }
  return 0;
}

function countPending() {
  if (api.value) {
    return api.value.data?.alerts?.filter(
      (alert) => alert.state === AlertsStatus.pending,
    ).length;
  }
  return 0;
}

function countInactive() {
  if (api.value) {
    return api.value.data?.alerts?.filter(
      (alert) => alert.state === AlertsStatus.inactive,
    ).length;
  }
  return 0;
}

start({ fetchData });
</script>
