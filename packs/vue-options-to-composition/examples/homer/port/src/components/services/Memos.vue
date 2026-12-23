<template>
  <Generic
    :item="item"
    :subtitle="isValueShown('version') ? displayVersion(version) : null"
    :status="reachabilityStatus()"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

defineOptions({ name: "Memos" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, isValueShown, reachabilityStatus, start } =
  useService(props, { name: "Memos" });

const userName = ref(null);
const version = ref(null);
const count = ref(null);

const authHeaders = computed(() => {
  return props.item.apikey
    ? { Authorization: `Bearer ${props.item.apikey}` }
    : {};
});
const badges = computed(() => {
  const badges = [];
  if (count.value !== null && count.value !== undefined) {
    badges.push({
      key: "memos",
      label: "Memos",
      value: count.value,
      showZero: true,
      tone: "success",
      cap: false,
    });
  }
  return badges;
});

async function fetchData() {
  const requests = [
    fetch("/api/instance/profile").then((profile) => {
      version.value = profile.version?.replace(/^v/, "") || null;
    }),
  ];
  if (props.item.apikey && isValueShown("memos")) {
    requests.push(fetchMemoCount());
  } else {
    count.value = null;
  }
  await load(...requests);
  if (serverError.value) {
    version.value = null;
    count.value = null;
  }
}

async function fetchMemoCount() {
  const init = { headers: authHeaders.value };
  userName.value ??= (await fetch("/api/auth/me", init)).user.name;
  const stats = await fetch(`/api/${userName.value}:getStats`, init);
  count.value = stats.totalMemoCount ?? 0;
}

start({ fetchData });
</script>
