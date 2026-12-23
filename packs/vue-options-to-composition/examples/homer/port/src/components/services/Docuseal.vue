<template>
  <Generic
    :item="item"
    :subtitle="serverError ? null : displayVersion(versionstring)"
    :status="reachabilityStatus()"
  />
</template>

<script setup>
import { ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Docuseal" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Docuseal", autoUpdate: false },
);

const versionstring = ref(null);

function fetchData() {
  return load(
    fetch("/version", {}, false).then((response) => {
      versionstring.value = response;
    }),
  );
}

start({ fetchData });
</script>
