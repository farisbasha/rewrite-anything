<template>
  <Generic :item="item" :title="serverError ? null : state" :status="status">
    <template v-if="!serverError" #subtitle>
      <template v-if="!error && display == 'text' && printing">
        <i class="fa-solid fa-gear mr-1"></i>
        <b v-if="completion">{{ displayPercent(completion, 0) }}</b>
        <span class="mx-1"> | </span>
        <span
          v-if="printTime"
          :title="`${displayDuration(printTimeLeft)} left`"
        >
          <i class="fa-solid fa-stopwatch mr-1"></i>
          {{ displayDuration(printTime) }}
        </span>
      </template>
      <template
        v-if="
          !error &&
          display == 'text' &&
          state == 'Operational' &&
          printer?.temperature
        "
      >
        <i class="fa-solid fa-temperature-half mr-1"></i>
        <b v-if="printer?.temperature?.bed">{{
          displayTemperature(printer.temperature.bed.actual, "°C", 0)
        }}</b>
        <span class="mx-1"> | </span>
        <b v-if="printer?.temperature?.tool0">{{
          displayTemperature(printer.temperature.tool0.actual, "°C", 0)
        }}</b>
      </template>
      <template v-if="!error && display == 'bar'">
        <progress
          v-if="completion"
          class="progress is-primary"
          :value="completion"
          max="100"
          :title="`${state} - ${displayPercent(completion, 0)}, ${displayDuration(
            printTimeLeft,
          )} left`"
        >
          {{ displayPercent(completion, 0) }}
        </progress>
      </template>
      <span v-if="error" :title="error">{{ error }}</span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import {
  displayDuration,
  displayPercent,
  displayTemperature,
} from "@/utils/format.js";

const PRINTER_STATE = {
  Operational: "online",
  Offline: "offline",
  Printing: "busy",
};

defineOptions({ name: "OctoPrint" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, optional, reachabilityStatus, start } =
  useService(props, { name: "OctoPrint" });

const printTime = ref(null);
const printTimeLeft = ref(null);
const completion = ref(null);
const state = ref(null);
const printer = ref(null);
const error = ref(null);

const display = computed(() => {
  return props.item.display == "bar" ? props.item.display : "text";
});
const printing = computed(() => {
  return state.value === "Printing";
});
const status = computed(() => {
  if (serverError.value || !state.value) {
    return reachabilityStatus();
  }
  return { state: PRINTER_STATE[state.value] ?? "warning", label: null };
});

async function fetchData() {
  await load(fetchStatus());
  if (serverError.value || state.value !== "Operational") {
    printer.value = null;
    return;
  }
  printer.value = await optional(
    fetch(`api/printer?apikey=${props.item.apikey}`),
  );
}

async function fetchStatus() {
  const response = await fetch(`api/job?apikey=${props.item.apikey}`);
  printTime.value = response.progress.printTime;
  printTimeLeft.value = response.progress.printTimeLeft;
  completion.value = response.progress.completion;
  state.value = response.state;
  error.value = response.error;
}

start({ fetchData });
</script>

<style scoped lang="scss">
.progress {
  height: 8px;
  width: 90%;
}
</style>
