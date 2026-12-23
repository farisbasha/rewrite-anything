<template>
  <Generic :item="item" :subtitle="statusMessage" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

const PAGE_STATE = {
  good: "online",
  warn: "warning",
  bad: "offline",
  maintenance: "maintenance",
};

const BEAT_STATE = {
  0: "offline",
  1: "online",
  2: "warning",
  3: "maintenance",
};

defineOptions({ name: "UptimeKuma" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "UptimeKuma" },
);

const incident = ref(null);
const heartbeat = ref(null);

const slug = computed(() => {
  return props.item.slug ? props.item.slug : "default";
});
const state = computed(() => {
  if (!incident.value) {
    return "";
  }
  return activeIncident.value ? "bad" : pageStatus.value;
});
const activeIncident = computed(() => {
  return incident.value?.incident ?? incident.value?.incidents?.[0];
});
const status = computed(() => {
  if (serverError.value) {
    return reachabilityStatus();
  }
  if (props.item.monitorId) {
    return monitorStatus.value;
  }
  return state.value
    ? { state: PAGE_STATE[state.value], label: displayPercent(uptime.value) }
    : null;
});
const monitorStatus = computed(() => {
  if (!heartbeat.value) {
    return null;
  }
  const beat = lastHeartBeatList.value[props.item.monitorId];
  if (!beat) {
    return { state: "unknown", label: "no data" };
  }
  return {
    state: BEAT_STATE[beat.status] ?? "unknown",
    label: displayPercent(
      heartbeat.value.uptimeList[`${props.item.monitorId}_24`] * 100,
    ),
  };
});
const lastHeartBeatList = computed(() => {
  let result = {};

  for (let id in heartbeat.value.heartbeatList) {
    let index = heartbeat.value.heartbeatList[id].length - 1;
    if (index >= 0) {
      result[id] = heartbeat.value.heartbeatList[id][index];
    }
  }

  return result;
});
const pageStatus = computed(() => {
  if (!heartbeat.value) {
    return "";
  }
  if (Object.keys(lastHeartBeatList.value).length === 0) {
    return "";
  }
  let result = "good";
  let hasUp = false;
  for (let id in lastHeartBeatList.value) {
    let beat = lastHeartBeatList.value[id];
    if (beat.status == 3) {
      return "maintenance";
    } else if (beat.status == 1) {
      hasUp = true;
    } else {
      result = "warn";
    }
  }
  if (!hasUp) {
    result = "bad";
  }
  return result;
});
const statusMessage = computed(() => {
  if (serverError.value || !incident.value) {
    return "";
  }
  if (activeIncident.value) {
    return activeIncident.value.title;
  }

  let message;
  switch (pageStatus.value) {
    case "good":
      message = "All Systems Operational";
      break;
    case "warn":
      message = "Partially Degraded Service";
      break;
    case "bad":
      message = "Degraded Service";
      break;
    case "maintenance":
      message = "Under Maintenance";
      break;
    default:
      message = "Unknown service status";
  }
  return message;
});
const uptime = computed(() => {
  if (!heartbeat.value) {
    return null;
  }
  let data = [];
  for (let id in lastHeartBeatList.value) {
    data.push(heartbeat.value.uptimeList[id + "_24"]);
  }
  const percent = data.reduce((a, b) => a + b, 0) / data.length || 0;
  return percent * 100;
});

function fetchData() {
  const now = Date.now();
  const requests = [
    fetch(`/api/status-page/heartbeat/${slug.value}?cachebust=${now}`).then(
      (heartbeat_) => {
        heartbeat.value = heartbeat_;
        if (
          props.item.monitorId &&
          !Object.hasOwn(heartbeat_.heartbeatList, props.item.monitorId)
        ) {
          throw new Error(
            `No monitor with id "${props.item.monitorId}" on status page "${slug.value}"`,
          );
        }
      },
    ),
  ];
  if (!props.item.monitorId) {
    requests.push(
      fetch(`/api/status-page/${slug.value}?cachebust=${now}`).then(
        (incident_) => {
          incident.value = incident_;
        },
      ),
    );
  }

  return load(...requests);
}

start({ fetchData });
</script>
