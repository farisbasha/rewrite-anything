<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displaySize } from "@/utils/format.js";

defineOptions({ name: "Immich" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Immich",
});

const users = ref(null);
const photos = ref(null);
const videos = ref(null);
const usage = ref(null);

const badges = computed(() => {
  return [
    {
      key: "users",
      label: "Users",
      value: users.value,
      tone: "success",
      cap: false,
    },
    {
      key: "photos",
      label: "Photos",
      value: photos.value,
      tone: "info",
      cap: false,
    },
    {
      key: "videos",
      label: "Videos",
      value: videos.value,
      tone: "warning",
      cap: false,
    },
    {
      key: "usage",
      label: "Usage",
      value: usage.value ? displaySize(usage.value) : null,
      tone: "neutral",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  const headers = {
    "x-api-key": props.item.apikey,
  };

  return load(
    fetch(`/api/server/statistics`, { headers }).then((stats) => {
      photos.value = stats.photos;
      videos.value = stats.videos;
      usage.value = stats.usage;
      users.value = stats.usageByUser.length;
    }),
  );
}

start({ fetchData });
</script>
