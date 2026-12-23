<template>
  <Generic :item="item" :badges="badges" />
</template>
<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Jellystat" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Jellystat",
});

const stats = ref(null);

const streams = computed(() => {
  return stats.value?.filter((stream) => "NowPlayingItem" in stream).length;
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
  const headers = {
    Authorization: `bearer ${props.item.apikey}`,
  };
  return load(
    fetch("/proxy/getSessions", { headers }).then((response) => {
      stats.value = response;
    }),
  );
}

start({ fetchData });
</script>
