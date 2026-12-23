<template>
  <Generic :item="item" :status="status">
    <template v-if="serverError === false" #subtitle>
      <i class="fa-solid fa-signal"></i> {{ up }}/{{ total }}
      <template v-if="avgRespTime > 0">
        <span class="mx-1"> | </span>
        <i class="fa-solid fa-stopwatch"></i>
        {{ displayLatency(avgRespTime) }} avg.
      </template>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayLatency, displayPercent } from "@/utils/format.js";

defineOptions({ name: "Gatus" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Gatus" },
);

const up = ref(0);
const down = ref(0);
const total = ref(0);
const avgRespTime = ref(NaN);
const percentageGood = ref(NaN);
const state = ref(null);

const status = computed(() => {
  if (serverError.value) {
    return reachabilityStatus();
  }
  return (
    state.value && {
      state: state.value,
      label: displayPercent(percentageGood.value, 0),
    }
  );
});

function fetchData() {
  return load(
    fetch("/api/v1/endpoints/statuses", {
      method: "GET",
    }).then((response) => {
      // Apply filtering by groups, if defined
      if (props.item.groups) {
        response = response?.filter((job) => {
          return props.item.groups.includes(job.group) === true;
        });
      }

      // Initialise counts, avg times
      total.value = response.length;
      up.value = 0;

      let totalrestime = 0;
      let totalresults = 0;

      response.forEach((job) => {
        if (job.results.at(-1)?.success === true) {
          up.value++;
        }

        if (!props.item.hideaverages) {
          // Update array of average times
          let totalduration = 0;
          let rescounter = 0;
          job.results.forEach((res) => {
            if (res.duration > 0) {
              totalduration += parseInt(res.duration, 10) / 1000000;
              rescounter++;
            }
          });

          totalrestime += totalduration;
          totalresults += rescounter;
        } else {
          totalrestime = 0;
          totalresults = 1;
        }
      });

      // Rest are down
      down.value = total.value - up.value;

      // Calculate overall average response time
      avgRespTime.value = totalrestime / totalresults;

      // Update representations
      if (up.value == 0 || total.value == 0) {
        percentageGood.value = 0;
      } else {
        percentageGood.value = Math.round((up.value / total.value) * 100);
      }

      // Status flag
      if (up.value == 0 && down.value == 0) {
        state.value = null;
      } else if (down.value == total.value) {
        state.value = "offline";
      } else if (up.value == total.value) {
        state.value = "online";
      } else {
        state.value = "warning";
      }
    }),
  );
}

start({ fetchData });
</script>
