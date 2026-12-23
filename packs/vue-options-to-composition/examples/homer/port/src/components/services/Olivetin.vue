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

defineOptions({ name: "Olivetin" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, reachabilityStatus, start } = useService(props, {
  name: "Olivetin",
  autoUpdate: false,
});

const versionstring = ref(null);

function fetchData() {
  return load(
    fetch("/webUiSettings.json").then((response) => {
      versionstring.value = response.CurrentVersion;
    }),
  );
}

start({ fetchData });
</script>
