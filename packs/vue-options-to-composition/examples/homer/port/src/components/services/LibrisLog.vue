<template>
  <Generic :item="item" :subtitle="statsText" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "LibrisLog" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "LibrisLog",
});

const stats = ref(null);

const statsText = computed(() => {
  if (serverError.value || !stats.value) return null;
  return `${stats.value.books_read} / ${stats.value.total_books} books read`;
});
const badges = computed(() => {
  return [
    {
      key: "reading",
      label: "Currently reading",
      value: stats.value?.books_reading,
      tone: "info",
      cap: false,
    },
    {
      key: "want-to-read",
      label: "Want to read",
      value: stats.value?.books_want_to_read,
      tone: "accent",
      cap: false,
    },
    connectionBadge(),
  ];
});

function fetchData() {
  const headers = {
    "X-API-Key": props.item.apikey,
  };
  return load(
    fetch("/api/books/stats", { headers }).then((data) => {
      stats.value = data;
    }),
  );
}

start({ fetchData });
</script>
