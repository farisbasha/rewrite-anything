<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Mylar" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Mylar",
});

const upcoming = ref(null);
const wanted = ref(null);

const badges = computed(() => {
  return [
    {
      key: "wanted",
      label: "Wanted",
      value: wanted.value,
      tone: "info",
      cap: false,
    },
    {
      key: "upcoming",
      label: "Upcoming",
      value: upcoming.value,
      tone: "accent",
      cap: false,
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api?cmd=getUpcoming&apikey=${props.item.apikey}`).then((u) => {
      upcoming.value = u.length;
    }),
    fetch(`/api?cmd=getWanted&apikey=${props.item.apikey}`).then((w) => {
      wanted.value = w.issues.length + w.annuals.length;
    }),
  );
}

start({ fetchData });
</script>
