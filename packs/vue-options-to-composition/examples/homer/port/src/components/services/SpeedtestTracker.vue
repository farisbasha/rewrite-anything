<template>
  <Generic :item="item" :badges="badges">
    <template v-if="speedtest && !serverError" #subtitle>
      <i class="fas fa-arrow-down"></i> {{ download }} Mbit/s |
      <i class="fas fa-arrow-up"></i> {{ upload }} Mbit/s |
      <i class="fas fa-stopwatch"></i> {{ ping }}
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayLatency } from "@/utils/format.js";

defineOptions({ name: "SpeedtestTracker" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "SpeedtestTracker",
});

const speedtest = ref(null);

const badges = computed(() => {
  return [connectionBadge()];
});
const download = computed(() => {
  return format(speedtest.value?.download);
});
const upload = computed(() => {
  return format(speedtest.value?.upload);
});
const ping = computed(() => {
  return displayLatency(parseFloat(speedtest.value?.ping)) ?? "n/a";
});

function fetchData() {
  return load(
    fetch("/api/speedtest/latest").then((response) => {
      speedtest.value = response.data;
    }),
  );
}

function format(value) {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number.toFixed(1) : "n/a";
}

start({ fetchData });
</script>
