<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "NetAlertx" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "NetAlertx",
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

function fetchData() {
  return load(
    fetch("/devices/totals", {
      headers: { Authorization: `Bearer ${props.item.apikey}` },
    }).then((response) => {
      total.value = response.total || response[0] || 0;
      connected.value = response.connected || response[1] || 0;
      newdevices.value = response.new || response[3] || 0;
      downalert.value = response.down || response[4] || 0;
    }),
  );
}

start({ fetchData });
</script>
