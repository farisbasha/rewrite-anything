<template>
  <Generic :item="item" :badges="badges">
    <template v-if="!serverError" #subtitle>
      <template v-for="(statItem, index) in item.stats" :key="statItem">
        <span v-if="stats[statItem]" :title="stats[statItem].label">
          <i :class="stats[statItem].icon"></i>
          {{ displayPercent(stats[statItem].value) }}
          <span v-if="index != item.stats.length - 1"> / </span>
        </span>
      </template>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

defineOptions({ name: "Glances" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "Glances",
});

const stats = ref([]);

const badges = computed(() => {
  return [connectionBadge()];
});

function fetchData() {
  return load(
    fetch(`/api/4/quicklook`).then((response) => {
      stats.value["load"] = {
        value: response.load,
        label: "System load",
        icon: "fa-solid fa-bolt",
      };
      stats.value["cpu"] = {
        value: response.cpu,
        label: `CPU usage (${response.cpu_name})`,
        icon: "fa-solid fa-microchip",
      };
      stats.value["mem"] = {
        value: response.mem,
        label: `RAM usage`,
        icon: "fa-solid fa-memory",
      };
      stats.value["swap"] = {
        value: response.swap,
        label: `Swap usage`,
        icon: "fa-solid fa-file-arrow-down",
      };
    }),
  );
}

start({ fetchData });
</script>
