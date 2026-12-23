<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "PiAlert" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "PiAlert",
});

const total = ref(null);
const connected = ref(null);
const newdevices = ref(null);
const downalert = ref(null);

const badges = computed(() => {
  return [
    {
      key: "total",
      label: "Total Devices",
      value: total.value,
      tone: "neutral",
      showZero: true,
      cap: false,
    },
    {
      key: "connected",
      label: "Connected Devices",
      value: connected.value,
      tone: "success",
      showZero: true,
      cap: false,
    },
    {
      key: "newdevices",
      label: "New Devices",
      value: newdevices.value,
      tone: "info",
      showZero: true,
    },
    {
      key: "downalert",
      label: "Down Alerts",
      value: downalert.value,
      tone: "danger",
      showZero: true,
    },
    connectionBadge(),
  ];
});

async function fetchData() {
  return load(
    fetch("/php/server/devices.php?action=getDevicesTotals").then(
      (response) => {
        total.value = response[0];
        connected.value = response[1];
        newdevices.value = response[3];
        downalert.value = response[4];
      },
    ),
  );
}

start({ fetchData });
</script>
