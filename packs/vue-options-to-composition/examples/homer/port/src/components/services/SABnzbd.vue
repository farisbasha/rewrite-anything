<template>
  <Generic :item="item" :badges="badges">
    <template v-if="!serverError && dlSpeed !== null" #subtitle>
      <span class="is-family-monospace">
        <i class="fas fa-download"></i>
        {{ downRate }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayRate } from "@/utils/format.js";

defineOptions({ name: "SABnzbd" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "SABnzbd",
});

const stats = ref(null);
const dlSpeed = ref(null);
const ulSpeed = ref(null);

const downloads = computed(() => {
  if (!stats.value) {
    return "";
  }
  return stats.value.noofslots;
});
const downRate = computed(() => {
  return displayRate(dlSpeed.value);
});
const badges = computed(() => {
  return [
    {
      key: "downloads",
      label: "Active downloads",
      value: downloads.value,
      tone: "info",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api?output=json&apikey=${props.item.apikey}&mode=queue`).then(
      (response) => {
        stats.value = response.queue;
        // `speed` carries a unit suffix ("512 K"); kbpersec is the number.
        dlSpeed.value = parseFloat(response.queue.kbpersec) * 1000;
      },
    ),
  );
}

start({ fetchData });
</script>
