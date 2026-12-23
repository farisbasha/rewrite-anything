<template>
  <Generic :item="item" :subtitle="blocked" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

const PROTECTION = {
  enabled: { state: "online", label: "enabled" },
  disabled: { state: "warning", label: "disabled" },
};

defineOptions({ name: "AdGuardHome" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "AdGuardHome" },
);

const serverStatus = ref(null);
const stats = ref(null);

const blocked = computed(() => {
  if (serverError.value || !stats.value) {
    return null;
  }
  const percent = displayPercent(
    (stats.value.num_blocked_filtering * 100) / stats.value.num_dns_queries,
  );
  return percent && `${percent} blocked`;
});
const status = computed(() => {
  if (serverError.value || !serverStatus.value) {
    return reachabilityStatus();
  }
  return serverStatus.value.protection_enabled
    ? PROTECTION.enabled
    : PROTECTION.disabled;
});

function fetchData() {
  const requests = [
    fetch("/control/status").then((status) => {
      serverStatus.value = status;
    }),
  ];

  if (!props.item.subtitle) {
    requests.push(
      fetch("/control/stats").then((s) => {
        stats.value = s;
      }),
    );
  }

  return load(...requests);
}

start({ fetchData });
</script>
