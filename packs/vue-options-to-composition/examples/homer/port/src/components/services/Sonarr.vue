<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const V3_API = "/api/v3";
const LEGACY_API = "/api";

defineOptions({ name: "Sonarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Sonarr",
});

const activity = ref(null);
const missing = ref(null);
const warnings = ref(null);
const errors = ref(null);

const apiPath = computed(() => {
  return props.item.legacyApi ? LEGACY_API : V3_API;
});
const badges = computed(() => {
  return [
    {
      key: "activity",
      label: "Activity",
      value: activity.value,
      tone: "info",
    },
    {
      key: "missing",
      label: "Missing",
      value: missing.value,
      tone: "accent",
      cap: false,
    },
    {
      key: "warnings",
      label: "Warning",
      value: warnings.value,
      tone: "warning",
    },
    { key: "errors", label: "Error", value: errors.value, tone: "danger" },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`${apiPath.value}/health?apikey=${props.item.apikey}`).then(
      (health) => {
        warnings.value = health.filter((h) => h.type === "warning").length;
        errors.value = health.filter((h) => h.type === "error").length;
      },
    ),
    fetch(`${apiPath.value}/queue?apikey=${props.item.apikey}`).then(
      (queue) => {
        activity.value = 0;
        if (props.item.legacyApi) {
          for (var i = 0; i < queue.length; i++) {
            if (queue[i].series) {
              activity.value++;
            }
          }
        } else {
          activity.value = queue.totalRecords;
        }
      },
    ),
    fetch(`${apiPath.value}/wanted/missing?apikey=${props.item.apikey}`).then(
      (missing_) => {
        missing.value = missing_.totalRecords;
      },
    ),
  );
}

start({ fetchData });
</script>
