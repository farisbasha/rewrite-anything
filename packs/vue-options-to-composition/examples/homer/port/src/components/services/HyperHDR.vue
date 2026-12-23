<template>
  <Generic
    :item="item"
    :subtitle="currentInstance && `Current instance: ${currentInstance}`"
    :status="reachabilityStatus()"
    :badges="badges"
  />
</template>
<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const ENDPPOINT_SERVER_INFO = "/json-rpc?request=";

defineOptions({ name: "HyperHDR" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, reachabilityStatus, start } = useService(props, {
  name: "HyperHDR",
});

const serverInfo = ref(null);

const instances = computed(() => {
  const found = serverInfo.value?.info?.instance;
  return found ?? [];
});

const currentInstance = computed(() => {
  const instanceId = serverInfo.value?.info?.currentInstance;
  return instances.value.find((instance) => instance.instance === instanceId)
    ?.friendly_name;
});

const running = computed(() => {
  if (!instances.value) {
    return 0;
  }

  return instances.value.filter((instance) => instance.running === true).length;
});

const stopped = computed(() => {
  if (!instances.value) {
    return 0;
  }

  return instances.value.length - running.value;
});

const badges = computed(() => {
  return [
    {
      key: "running",
      label: "Running",
      value: running.value,
      tone: "success",
    },
    {
      key: "stopped",
      label: "Stopped",
      value: stopped.value,
      tone: "neutral",
    },
  ];
});

async function fetchData() {
  const headers = {};

  const command = {
    command: "serverinfo",
  };

  const requestUrl = `${ENDPPOINT_SERVER_INFO}${encodeURIComponent(
    JSON.stringify(command),
  )}`;

  return load(
    fetch(requestUrl, { headers }).then((response) => {
      serverInfo.value = response;
    }),
  );
}

start({ fetchData });
</script>
