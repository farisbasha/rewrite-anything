<template>
  <Generic :item="item" :subtitle="documents" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

defineOptions({ name: "Paperless" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, requireConfig, connectionBadge, start } =
  useService(props, { name: "Paperless" });

const api = ref(null);

const badges = computed(() => {
  return [connectionBadge()];
});
const documents = computed(() => {
  if (serverError.value || !api.value) {
    return null;
  }
  return `happily storing ${displayCount(api.value.count, "document")}`;
});

async function fetchData() {
  if (!requireConfig("apikey")) {
    return;
  }

  return load(
    fetch("/api/documents/?page_size=1", {
      headers: {
        Authorization: "Token " + props.item.apikey,
      },
    }).then((a) => {
      api.value = a;
    }),
  );
}

start({ fetchData });
</script>
