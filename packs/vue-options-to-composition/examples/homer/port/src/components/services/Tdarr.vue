<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Tdarr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Tdarr",
});

const stats = ref(null);

const queue = computed(() => {
  return stats.value?.table1Count;
});
const errored = computed(() => {
  return stats.value?.table6Count;
});
const badges = computed(() => {
  return [
    {
      key: "queue",
      label: "Queued items",
      value: queue.value,
      tone: "info",
      cap: false,
    },
    {
      key: "errored",
      label: "Errored items",
      value: errored.value,
      tone: "danger",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  const options = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      headers: { "content-Type": "application/json" },
      data: {
        collection: "StatisticsJSONDB",
        mode: "getById",
        docID: "statistics",
        obj: {},
      },
      timeout: 1000,
    }),
  };

  return load(
    fetch(`/api/v2/cruddb`, options).then((response) => {
      stats.value = response;
    }),
  );
}

start({ fetchData });
</script>
