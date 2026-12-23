<template>
  <Generic :item="item" :subtitle="version" :status="reachabilityStatus()" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "TruenasScale" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, reachabilityStatus, start } = useService(props, {
  name: "TruenasScale",
  autoUpdate: false,
});

const versionstring = ref(null);

const version = computed(() => {
  return displayVersion(versionstring.value?.replace(/^TrueNAS-(SCALE-)?/, ""));
});

function fetchData() {
  const headers = props.item.api_token
    ? { Authorization: `Bearer ${props.item.api_token}` }
    : {};

  return load(
    fetch("/api/v2.0/system/version", { headers }).then((version) => {
      versionstring.value = version;
    }),
  );
}

start({ fetchData });
</script>
