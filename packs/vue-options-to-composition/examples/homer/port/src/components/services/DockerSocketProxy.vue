<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "DockerSocketProxy" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "DockerSocketProxy",
});

const running = ref(null);
const stopped = ref(null);
const errors = ref(null);

const badges = computed(() => {
  return [
    {
      key: "running",
      label: "Running Containers",
      value: running.value,
      tone: "success",
      cap: false,
    },
    {
      key: "stopped",
      label: "Stopped Containers",
      value: stopped.value,
      tone: "neutral",
      cap: false,
    },
    { key: "errors", label: "Error", value: errors.value, tone: "danger" },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch("/containers/json?all=true").then((containers) => {
      running.value = containers.filter(
        (container) => container.State === "running",
      ).length;
      stopped.value = containers.filter(
        (container) => container.State === "exited",
      ).length;
    }),
  );
}

start({ fetchData });
</script>
