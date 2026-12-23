<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Bazarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Bazarr",
});

const counts = ref(null);
const versionstring = ref(null);

const badges = computed(() => {
  return [
    {
      key: "missing",
      label: "Missing subtitles",
      value: counts.value && counts.value.episodes + counts.value.movies,
      tone: "accent",
      cap: false,
    },
    {
      key: "warnings",
      label: "Warning",
      value: counts.value && counts.value.status + counts.value.providers,
      tone: "warning",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  const headers = { "X-Api-Key": props.item.apikey };
  const requests = [
    fetch("/api/badges", { headers }).then((c) => {
      counts.value = c;
    }),
  ];

  if (!props.item.subtitle) {
    requests.push(
      fetch("/api/system/status", { headers }).then(({ data }) => {
        versionstring.value = data.bazarr_version;
      }),
    );
  }

  return load(...requests);
}

start({ fetchData });
</script>
