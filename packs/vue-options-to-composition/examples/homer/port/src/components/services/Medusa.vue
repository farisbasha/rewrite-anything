<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Medusa" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Medusa",
});

const stats = ref(null);

const badges = computed(() => {
  return [
    {
      key: "news",
      label: "News",
      value: stats.value?.system?.news?.unread,
      tone: "neutral",
    },
    {
      key: "warnings",
      label: "Warning",
      value: stats.value?.main?.logs?.numWarnings,
      tone: "warning",
    },
    {
      key: "errors",
      label: "Error",
      value: stats.value?.main?.logs?.numErrors,
      tone: "danger",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch("/api/v2/config", {
      headers: { "X-Api-Key": props.item.apikey },
    }).then((conf) => {
      stats.value = conf;
    }),
  );
}

start({ fetchData });
</script>
