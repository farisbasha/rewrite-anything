<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const V3_API = "/api/v3";
const LEGACY_API = "/api";

defineOptions({ name: "Radarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Radarr",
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
  const apikey = props.item.apikey;

  // Both feed warnings/errors, so they are assigned once rather than
  // incremented from two concurrent responses.
  const health = fetch(`${apiPath.value}/health?apikey=${apikey}`).then(
    (entries) => ({
      warnings: entries.filter((h) => h.type == "warning").length,
      errors: entries.filter((h) => h.type == "error").length,
    }),
  );

  const requests = [
    fetch(`${apiPath.value}/queue?apikey=${apikey}`).then((queue) => {
      activity.value = props.item.legacyApi
        ? queue.filter((entry) => entry.movie).length
        : queue.totalRecords;
    }),
  ];

  if (props.item.legacyApi) {
    requests.push(
      health.then((counts) => {
        warnings.value = counts.warnings;
        errors.value = counts.errors;
      }),
    );
  } else {
    requests.push(
      Promise.all([
        health,
        fetch(`${apiPath.value}/queue/details?apikey=${apikey}`),
      ]).then(([counts, queue]) => {
        warnings.value =
          counts.warnings +
          queue.filter((e) => e.trackedDownloadStatus == "warning").length;
        errors.value =
          counts.errors +
          queue.filter((e) => e.trackedDownloadStatus == "error").length;
      }),
      fetch(`${apiPath.value}/wanted/missing?pageSize=1&apikey=${apikey}`).then(
        (overview) =>
          fetch(
            `${apiPath.value}/wanted/missing?pageSize=${overview.totalRecords}&apikey=${apikey}`,
          ).then((movies) => {
            missing.value = movies.records.filter(
              (m) => m.monitored && m.isAvailable && !m.hasFile,
            ).length;
          }),
      ),
    );
  }

  return load(...requests);
}

start({ fetchData });
</script>
