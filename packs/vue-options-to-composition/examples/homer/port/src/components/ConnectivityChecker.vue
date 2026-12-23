<template>
  <div
    v-if="offline"
    class="offline-message mb-4"
    role="alert"
    aria-live="polite"
  >
    <i class="fa-solid fa-triangle-exclamation"></i>
    <h1>
      Network unreachable
      <button
        aria-label="Retry connection check"
        class="retry-button"
        @click="checkOffline"
      >
        <i class="fas fa-redo-alt"></i>
      </button>
    </h1>
    <p>
      <a
        href="https://github.com/homer-dashboard/homer/blob/main/docs/configuration.md#connectivity-checks"
        >More information →</a
      >
    </p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import updateScheduler from "@/utils/updateScheduler.js";
import { schedulerKey } from "@/composables/useService.js";

defineOptions({ name: "ConnectivityChecker" });

const props = defineProps({
  updateIntervalMs: {
    type: [Number, Boolean],
    default: 60000,
  },
});
// The original emitted it without an `emits` option; declared here so emit() exists (comp.03)
const emit = defineEmits(["network-status-update"]);

const offline = ref(false);
const checks = ref(0);
// What the scheduler is given in place of `this` (mixin.06)
const key = schedulerKey("ConnectivityChecker");

const interval = computed(() =>
  offline.value ? 10000 : parseInt(props.updateIntervalMs, 10) || 0,
);

function checkOffline() {
  const check = ++checks.value;

  // Global online check
  if (!navigator.onLine) {
    offline.value = true;
    emit("network-status-update", true);
    return;
  }

  // Check if the current URL is reachable
  const aliveCheckUrl = new URL(window.location);
  aliveCheckUrl.searchParams.set("t", new Date().valueOf());

  const controller = new AbortController();
  setTimeout(() => controller.abort(), 10000);

  return fetch(aliveCheckUrl, {
    method: "HEAD",
    cache: "no-store",
    redirect: "manual",
    signal: controller.signal,
  })
    .then(function (response) {
      if (check !== checks.value) {
        return;
      }
      // opaqueredirect means request has been redirected, to auth provider probably
      if (
        (response.type === "opaqueredirect" && !response.ok) ||
        [401, 403].indexOf(response.status) != -1
      ) {
        window.location.href = aliveCheckUrl;
      }
      offline.value = !response.ok;
    })
    .catch(function () {
      if (check === checks.value) {
        offline.value = true;
      }
    })
    .finally(function () {
      if (check === checks.value) {
        emit("network-status-update", offline.value);
      }
    });
}

// An immediate watcher ran before `created` in the Options API (watch.03)
watch(
  interval,
  (value) => {
    if (value > 0) {
      updateScheduler.register(key, value, checkOffline);
    } else {
      updateScheduler.unregister(key);
    }
  },
  { immediate: true },
);

// created
const url = new URL(window.location);
if (/^\d+$/.test(url.searchParams.get("t"))) {
  url.searchParams.delete("t");
  window.history.replaceState({}, document.title, url.href);
}
checkOffline();

window.addEventListener("online", checkOffline, false);
window.addEventListener("offline", checkOffline, false);

onBeforeUnmount(() => {
  updateScheduler.unregister(key);
  window.removeEventListener("online", checkOffline);
  window.removeEventListener("offline", checkOffline);
});

// App calls `$refs.checker?.checkOffline()`: closed by default without defineExpose (comp.05)
defineExpose({ checkOffline });
</script>
