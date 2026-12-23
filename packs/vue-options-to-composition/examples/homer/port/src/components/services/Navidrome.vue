<template>
  <Generic
    :item="item"
    :subtitle="lastScan"
    :status="status"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Navidrome" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, requireConfig, reachabilityStatus, start } =
  useService(props, { name: "Navidrome" });

const tracks = ref(null);
const scan = ref(null);

const status = computed(() => {
  if (serverError.value || !scan.value?.scanning) {
    return reachabilityStatus();
  }
  return { state: "busy", label: "scanning" };
});
const lastScan = computed(() => {
  const time = Date.parse(scan.value?.lastScan);
  if (serverError.value || !(time > 0)) {
    return null;
  }
  const date = new Date(time);
  const when = date.toLocaleString(undefined, {
    year:
      date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `Last scan: ${when}`;
});
const badges = computed(() => {
  return [
    {
      key: "tracks",
      label: "Tracks",
      value: serverError.value ? null : tracks.value,
      tone: "info",
      cap: false,
    },
  ];
});

function fetchData() {
  if (!requireConfig("apikey")) {
    return;
  }
  return load(
    fetch("/rest/getScanStatus", {
      method: "POST",
      body: new URLSearchParams({
        apiKey: props.item.apikey,
        v: "1.16.1",
        c: "homer",
        f: "json",
      }),
    }).then((body) => {
      const response = body?.["subsonic-response"];
      if (response?.status !== "ok") {
        throw new Error(
          response?.error?.message ?? "Unexpected answer from Navidrome",
        );
      }
      scan.value = response.scanStatus ?? null;
      if (scan.value && !scan.value.scanning) {
        tracks.value = scan.value.count;
      }
    }),
  );
}

start({ fetchData });
</script>
