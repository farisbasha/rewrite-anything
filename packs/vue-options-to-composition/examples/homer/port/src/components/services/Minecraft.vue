<template>
  <Generic :item="displayItem" :subtitle="subtitle" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const MCSRVSTAT_API = "https://api.mcsrvstat.us/3";

// card-contract: off fetch -- a third-party public API, which rejects the proxy credentials and headers
defineOptions({ name: "Minecraft" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const {
  serverError,
  load,
  endpoint,
  requireConfig,
  reachabilityStatus,
  start,
} = useService(props, { name: "Minecraft" });

const server = ref(null);

const online = computed(() => {
  return !serverError.value && server.value?.online === true;
});
const displayItem = computed(() => {
  const icon =
    props.item.useServerIcon !== false && online.value && server.value.icon;
  return icon ? { ...props.item, logo: icon } : props.item;
});
const subtitle = computed(() => {
  if (!online.value) {
    return null;
  }
  const { software, version, players } = server.value;
  return [
    `${players?.online ?? 0}/${players?.max ?? 0} players`,
    software,
    version,
  ]
    .filter(Boolean)
    .join(" | ");
});
const status = computed(() => {
  if (serverError.value !== false) {
    return reachabilityStatus();
  }
  return online.value
    ? { state: "online", label: "online" }
    : { state: "offline", label: "offline" };
});

function fetchData() {
  if (!requireConfig("host")) {
    return;
  }
  const api = props.item.endpoint ? endpoint() : MCSRVSTAT_API;
  return load(
    fetch(`${api}/${props.item.host}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Failed to fetch resource: (${response.status} error)`,
          );
        }
        return response.json();
      })
      .then((s) => {
        server.value = s;
      }),
  );
}

start({ fetchData });
</script>
