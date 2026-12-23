<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Scrutiny" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Scrutiny",
});

const passed = ref(null);
const failed = ref(null);
const unknown = ref(null);

const badges = computed(() => {
  return [
    {
      key: "passed",
      label: "Passed",
      value: passed.value,
      tone: "success",
      cap: false,
    },
    { key: "failed", label: "Failed", value: failed.value, tone: "danger" },
    {
      key: "unknown",
      label: "Unknown",
      value: unknown.value,
      tone: "warning",
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api/summary`).then((scrutinyData) => {
      const devices = Object.values(scrutinyData.data.summary);
      const availableDevices = devices.filter(
        (device) =>
          device.device.archived === false && !device.device.DeletedAt,
      );
      passed.value =
        availableDevices.filter((device) => device.device.device_status === 0)
          ?.length || 0;
      failed.value =
        availableDevices.filter(
          (device) =>
            device.device.device_status > 0 && device.device.device_status <= 3,
        )?.length || 0;
      unknown.value =
        availableDevices.length - (passed.value + failed.value) || 0;
    }),
  );
}

start({ fetchData });
</script>
