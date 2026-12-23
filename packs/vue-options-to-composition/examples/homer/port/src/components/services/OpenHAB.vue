<template>
  <Generic :item="item" :subtitle="details" :status="reachabilityStatus()" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

defineOptions({ name: "OpenHAB" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  {
    name: "OpenHAB",
  },
);

const things = ref(null);
const items = ref(null);

const headers = computed(() => {
  const basicAuth = `${props.item.apikey}:`;

  return {
    Authorization: `Basic ${btoa(basicAuth)}`,
  };
});
const details = computed(() => {
  if (serverError.value) {
    return null;
  }

  const details = [];

  if (props.item.things && things.value) {
    details.push(
      `${displayCount(things.value.count, "thing")} (${things.value.online} Online)`,
    );
  }

  if (props.item.items && items.value) {
    details.push(displayCount(items.value.count, "item"));
  }

  return details.join(", ") || null;
});

function fetchData() {
  // renamed from `headers` (it would shadow the computed); same value
  const requestHeaders = headers.value;

  return load(
    fetch("/rest/systeminfo", { headers: requestHeaders }).then((response) => {
      if (!response?.systemInfo) {
        throw new Error("Unexpected answer from /rest/systeminfo");
      }
      if (props.item.subtitle) {
        return;
      }
      return Promise.all([
        props.item.things &&
          fetch("/rest/things?summary=true", { headers: requestHeaders }).then(
            (thingList) => {
              things.value = {
                count: thingList.length,
                online: thingList.filter(
                  (thing) => thing.statusInfo.status === "ONLINE",
                ).length,
              };
            },
          ),
        props.item.items &&
          fetch("/rest/items", { headers: requestHeaders }).then((itemList) => {
            items.value = { count: itemList.length };
          }),
      ]);
    }),
  );
}

start({ fetchData });
</script>
