<template>
  <Generic :item="item" :subtitle="details" :status="reachabilityStatus()" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

defineOptions({ name: "HomeAssistant" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "HomeAssistant" },
);

const serverConfig = ref(null);
const entities = ref(null);

const headers = computed(() => {
  return {
    Authorization: `Bearer ${props.item.apikey}`,
    "Content-Type": "application/json",
  };
});
const shownItems = computed(() => {
  return [].concat(props.item.items ?? ["name", "version"]);
});
const details = computed(() => {
  if (serverError.value || !serverConfig.value) {
    return null;
  }

  return shownItems.value
    .map((key) => {
      switch (key) {
        case "version":
          return `v${serverConfig.value.version ?? ""}`;
        case "name":
          return `${serverConfig.value.location_name ?? ""}`;
        case "entities":
          return displayCount(entities.value, "entity", "entities");
        default:
          return `undefined key ${key} `;
      }
    })
    .join(props.item.separator || " ");
});

function fetchData() {
  // `headers` is the computed above; the local copy gets another name to avoid shadowing it
  const requestHeaders = headers.value;

  return load(
    fetch("/api/", { headers: requestHeaders }).then((response) => {
      if (!response?.message) {
        throw new Error("Unexpected answer from /api/");
      }
      if (props.item.subtitle) {
        return;
      }
      return Promise.all([
        fetch("/api/config", { headers: requestHeaders }),
        shownItems.value.includes("entities")
          ? fetch("/api/states", { headers: requestHeaders })
          : null,
      ]).then(([config, states]) => {
        serverConfig.value = config;
        entities.value = states?.length ?? null;
      });
    }),
  );
}

start({ fetchData });
</script>
