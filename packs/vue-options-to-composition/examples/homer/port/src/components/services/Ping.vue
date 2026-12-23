<template>
  <Generic :item="item" :subtitle="rttLabel" :status="reachabilityStatus()" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayLatency } from "@/utils/format.js";

defineOptions({ name: "Ping" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Ping" },
);

const rtt = ref(null);

const rttLabel = computed(() =>
  serverError.value === false ? displayLatency(rtt.value) : null,
);

function fetchData() {
  const method =
    typeof props.item.method === "string"
      ? props.item.method.toUpperCase()
      : "HEAD";

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    console.error(`Ping: ${method} is not a supported HTTP method`);
    serverError.value = true;
    return;
  }

  const startTime = performance.now();
  const timeout = parseInt(props.item.timeout, 10) || 2000;
  const params = {
    method,
    signal: AbortSignal.timeout(timeout),
  };

  return load(
    fetch("/", params, false).then(
      () => {
        rtt.value = performance.now() - startTime;
      },
      (e) => {
        rtt.value = null;
        throw e;
      },
    ),
  );
}

start({ fetchData });
</script>
