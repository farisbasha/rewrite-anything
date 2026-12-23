<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Healthchecks" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, requireConfig, connectionBadge, start } = useService(
  props,
  { name: "Healthchecks" },
);

const api = ref(null);

const badges = computed(() => {
  return [
    {
      key: "up",
      label: "Up",
      value: count("up"),
      tone: "success",
      cap: false,
    },
    {
      key: "down",
      label: "Down",
      value: count("down"),
      tone: "danger",
    },
    {
      key: "grace",
      label: "Grace",
      value: count("grace"),
      tone: "warning",
    },
    connectionBadge(),
  ];
});

function count(status) {
  return api.value?.checks?.filter(
    (check) => check.status.toLowerCase() === status,
  ).length;
}

async function fetchData() {
  if (!requireConfig("apikey")) {
    return;
  }

  const headers = {
    "X-Api-Key": props.item.apikey,
  };

  return load(
    fetch("/api/v1/checks/", { headers }).then((a) => {
      api.value = a;
    }),
  );
}

start({ fetchData });
</script>
