<template>
  <Generic :item="item" :subtitle="user" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Authelia" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Authelia" },
);

const signedIn = ref(null);
const user = ref(null);

const status = computed(() => {
  if (serverError.value || signedIn.value === null) {
    return reachabilityStatus();
  }
  return signedIn.value
    ? { state: "online", label: "signed in" }
    : { state: "unknown", label: "signed out" };
});

function fetchData() {
  return load(
    fetch("/api/user/info").then(
      (response) => {
        const info = response?.data ?? {};
        signedIn.value = true;
        user.value = info.display_name || info.emails?.[0] || null;
      },
      (e) => {
        user.value = null;
        if (e.cause?.status === 403) {
          signedIn.value = false;
          return;
        }
        signedIn.value = null;
        throw e;
      },
    ),
  );
}

start({ fetchData });
</script>
