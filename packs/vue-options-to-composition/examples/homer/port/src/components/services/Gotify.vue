<template>
  <Generic :item="item" :subtitle="messageCount" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { capCount, displayCount } from "@/utils/format.js";

defineOptions({ name: "Gotify" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Gotify" },
);

const health = ref({});
const messages = ref(0);

const messageCount = computed(() => {
  if (serverError.value || !messages.value) {
    return null;
  }
  return displayCount(capCount(messages.value), "message");
});
const status = computed(() => {
  if (serverError.value || !health.value?.health) {
    return reachabilityStatus();
  }
  const statuses = [health.value.health, health.value.database];

  if (statuses.includes("red")) {
    return { state: "offline" };
  } else if (statuses.includes("orange")) {
    return { state: "warning" };
  }

  return { state: "online" };
});

async function fetchData() {
  const requests = [
    fetch(`/health`).then((h) => {
      health.value = h;
    }),
  ];
  if (props.item.apikey) {
    requests.push(fetchMessages());
  }
  await load(...requests);
}

async function fetchMessages() {
  const response = await fetch(`/message?limit=100`, {
    headers: { "X-Gotify-Key": props.item.apikey },
  });
  messages.value = response.messages.length;
}

start({ fetchData });
</script>
