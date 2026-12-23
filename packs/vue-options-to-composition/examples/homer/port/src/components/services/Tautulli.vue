<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Tautulli" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Tautulli",
});

const stats = ref(null);

const streams = computed(() => {
  return stats.value?.stream_count;
});
const badges = computed(() => {
  return [
    {
      key: "streams",
      label: "Active streams",
      value: streams.value,
      tone: "success",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api/v2?apikey=${props.item.apikey}&cmd=get_activity`).then(
      (response) => {
        stats.value = response.response.data;
      },
    ),
  );
}

start({ fetchData });
</script>
