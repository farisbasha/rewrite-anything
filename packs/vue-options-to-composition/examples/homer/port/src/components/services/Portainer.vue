<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :status="reachabilityStatus()"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Portainer" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, reachabilityStatus, start } = useService(props, {
  name: "Portainer",
});

const containers = ref(null);
const versionstring = ref(null);

const running = computed(() => {
  if (!containers.value) {
    return "";
  }
  return containers.value.filter((container) => {
    return container.State.toLowerCase() === "running";
  }).length;
});
const dead = computed(() => {
  if (!containers.value) {
    return "";
  }
  return containers.value.filter((container) => {
    return container.State.toLowerCase() === "dead";
  }).length;
});
const misc = computed(() => {
  if (!containers.value) {
    return "";
  }
  return containers.value.filter((container) => {
    return (
      container.State.toLowerCase() !== "running" &&
      container.State.toLowerCase() !== "dead"
    );
  }).length;
});
const badges = computed(() => {
  return [
    {
      key: "running",
      label: "Running",
      value: running.value,
      tone: "success",
      cap: false,
    },
    { key: "dead", label: "Dead", value: dead.value, tone: "danger" },
    {
      key: "misc",
      label: "Other (creating, paused, exited, etc.)",
      value: misc.value,
      tone: "neutral",
      cap: false,
    },
  ];
});

function fetchData() {
  const headers = {
    "X-Api-Key": props.item.apikey,
  };

  return load(
    fetch("/api/status", { headers }).then((response) => {
      versionstring.value = response.Version;
    }),
    fetchContainers(headers),
  );
}

async function fetchContainers(headers) {
  const endpoints = await fetch("/api/endpoints", { headers });
  const wanted = endpoints.filter(
    (endpoint) =>
      !props.item.environments ||
      props.item.environments.includes(endpoint.Name),
  );

  // One dead environment must not blank the others, but still reports.
  const results = await Promise.allSettled(
    wanted.map((endpoint) =>
      fetch(`/api/endpoints/${endpoint.Id}/docker/containers/json?all=1`, {
        headers,
      }),
    ),
  );

  containers.value = results
    .filter((result) => result.status === "fulfilled")
    .flatMap((result) => result.value);

  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    throw failed.reason;
  }
}

start({ fetchData });
</script>
