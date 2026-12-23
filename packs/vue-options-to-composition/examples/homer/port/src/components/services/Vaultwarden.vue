<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :status="reachabilityStatus()"
  />
</template>

<script setup>
import { ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Vaultwarden" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, reachabilityStatus, start } = useService(props, {
  name: "Vaultwarden",
  autoUpdate: false,
});

const versionstring = ref(null);

function fetchData() {
  return load(
    fetch("api/version").then((response) => {
      versionstring.value = response;
    }),
  );
}

start({ fetchData });
</script>
