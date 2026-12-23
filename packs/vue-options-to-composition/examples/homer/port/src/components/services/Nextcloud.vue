<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :status="status"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Nextcloud" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Nextcloud" },
);

const versionstring = ref(null);
const maintenance = ref(null);

const status = computed(() => {
  if (serverError.value || !maintenance.value) {
    return reachabilityStatus();
  }
  return { state: "warning", label: "maintenance" };
});

function fetchData() {
  return load(
    fetch("/status.php").then((response) => {
      versionstring.value = response.versionstring;
      maintenance.value = response.maintenance;
    }),
  );
}

start({ fetchData });
</script>
