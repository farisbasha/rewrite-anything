<template>
  <Generic
    :item="item"
    :subtitle="unreadText"
    :status="status"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Miniflux" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, connectionBadge, start } =
  useService(props, { name: "Miniflux" });

const unreadEntries = ref(0);
const unreadFeeds = ref(0);

const style = computed(() => {
  return props.item.style ?? "status";
});
const unreadText = computed(() => {
  if (serverError.value || !unreadEntries.value) {
    return null;
  }
  return unreadFeeds.value < 2
    ? `${unreadEntries.value} unread`
    : `${unreadEntries.value} unread in ${unreadFeeds.value} feeds`;
});
const status = computed(() => {
  if (style.value !== "status") {
    return null;
  }
  if (serverError.value === false && unreadEntries.value > 0) {
    return { state: "warning", label: "unread" };
  }
  return reachabilityStatus();
});
const badges = computed(() => {
  if (style.value === "status") {
    return [];
  }
  return [
    {
      key: "unread",
      label: "Unread",
      value: unreadEntries.value,
      tone: "warning",
      cap: false,
    },
    connectionBadge(),
  ];
});

async function fetchData() {
  const headers = {
    "X-Auth-Token": props.item.apikey,
  };

  return load(
    fetch("/v1/feeds/counters", { headers }).then((counters) => {
      const unreads = Object.values(counters.unreads || {});
      unreadFeeds.value = unreads.length;
      unreadEntries.value = unreads.reduce(
        (accumulator, value) => accumulator + value,
        0,
      );
    }),
  );
}

start({ fetchData });
</script>
