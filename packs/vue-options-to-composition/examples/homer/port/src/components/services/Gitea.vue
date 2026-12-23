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

defineOptions({ name: "Gitea" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Gitea", autoUpdate: false },
);

const versionstring = ref(null);

function fetchData() {
  return load(
    fetch("/swagger.v1.json").then((response) => {
      versionstring.value = response.info.version;
    }),
  );
}

start({ fetchData });
</script>
