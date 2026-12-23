<template>
  <Generic
    :item="item"
    :subtitle="upsLoad && `${upsLoad} UPS Load`"
    :status="status"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

defineOptions({ name: "PeaNUT" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "PeaNUT" },
);

const ups_status = ref("");
const ups_load = ref(null);

const status = computed(() => {
  const status = ups_status.value;
  if (serverError.value || !status) return reachabilityStatus();
  if (status.includes("LB")) return { state: "offline", label: "low battery" };
  if (status.includes("OB")) return { state: "warning", label: "on battery" };
  if (status.includes("OL")) return { state: "online", label: "online" };
  return { state: "unknown", label: "unknown" };
});
const upsLoad = computed(() => {
  return !serverError.value && ups_load.value !== null
    ? displayPercent(Number(ups_load.value))
    : null;
});

function fetchData() {
  const device = props.item.device || "";

  return load(
    fetch(`/api/v1/devices/${device}`).then((result) => {
      ups_status.value = result["ups.status"] || "";
      ups_load.value = result["ups.load"] ?? null;
    }),
  );
}

start({ fetchData });
</script>
