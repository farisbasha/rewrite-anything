<template>
  <Generic :item="item" :subtitle="subtitle" :status="status" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

const BLOCKING_STATE = {
  enabled: "online",
  disabled: "warning",
  failed: "warning",
  unknown: "unknown",
};

defineOptions({ name: "PiHole" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "PiHole" },
);

const blocking = ref(null);
const percent_blocked = ref(null);
const sessionId = ref(null);
const sessionExpiry = ref(null);
const retryCount = ref(0);
const maxRetries = ref(3);
const retryDelay = ref(5000);
// Picked in the card's own created, read by the mixin in beforeMount (mixin.05): a plain variable (state.04)
let autoUpdateMethod;

const status = computed(() => {
  if (serverError.value || !blocking.value) {
    return reachabilityStatus();
  }
  return { state: BLOCKING_STATE[blocking.value], label: blocking.value };
});
const subtitle = computed(() => {
  if (serverError.value) {
    return null;
  }
  const percent =
    percent_blocked.value !== null && percent_blocked.value >= 0
      ? displayPercent(Number(percent_blocked.value))
      : null;
  return percent && `${percent} blocked`;
});
const isAuthenticated = computed(
  () =>
    sessionId.value && sessionExpiry.value && Date.now() < sessionExpiry.value,
);

function loadCachedSession() {
  try {
    const cachedSession = localStorage.getItem(
      `pihole_session_${props.item.url}`,
    );
    if (cachedSession) {
      const session = JSON.parse(cachedSession);
      if (session.expiry > Date.now()) {
        sessionId.value = session.sid;
        sessionExpiry.value = session.expiry;
      } else {
        removeCacheSession();
      }
    }
  } catch (e) {
    console.error(`Failed to load cached session: ${e}`);
    removeCacheSession();
  }
}

function removeCacheSession() {
  localStorage.removeItem(`pihole_session_${props.item.url}`);
  sessionId.value = null;
  sessionExpiry.value = null;
}

async function authenticate() {
  const authResponse = await fetch("/api/auth", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password: props.item.apikey }),
  });

  if (!authResponse?.session?.sid) {
    throw new Error("Invalid authentication response");
  }

  sessionId.value = authResponse.session.sid;
  sessionExpiry.value = Date.now() + authResponse.session.validity * 1000;

  localStorage.setItem(
    `pihole_session_${props.item.url}`,
    JSON.stringify({
      sid: sessionId.value,
      expiry: sessionExpiry.value,
    }),
  );
}

function fetchStatus() {
  return load(fetchStats());
}

async function fetchStats() {
  if (!isAuthenticated.value && props.item.apikey) {
    await authenticate();
  }

  try {
    const [summary_response, status_response] = await Promise.all([
      fetch(`api/stats/summary?sid=${encodeURIComponent(sessionId.value)}`),
      fetch(`api/dns/blocking?sid=${encodeURIComponent(sessionId.value)}`),
    ]);

    if (
      summary_response?.queries?.percent_blocked === undefined ||
      status_response?.blocking === undefined
    ) {
      throw new Error("Invalid response format");
    }

    blocking.value = status_response.blocking;
    percent_blocked.value = summary_response.queries.percent_blocked;
    retryCount.value = 0;
  } catch (e) {
    const rejected = [401, 403].includes(e.cause?.status);
    if (rejected) {
      removeCacheSession();
    }
    if (rejected && props.item.apikey && retryCount.value < maxRetries.value) {
      retryCount.value++;
      await new Promise((resolve) => setTimeout(resolve, retryDelay.value));
      return fetchStats();
    }
    throw e;
  }
}

function fetchStatus_v5() {
  const authQueryParams = props.item.apikey
    ? `?summaryRaw&auth=${props.item.apikey}`
    : "";
  return load(
    fetch(`/api.php${authQueryParams}`).then((result) => {
      blocking.value = result.status;
      percent_blocked.value = result.ads_percentage_today;
    }),
  );
}

// The mixin's created (no fetchData here), then the card's own created (mixin.04)
start({ autoUpdateMethod: () => autoUpdateMethod });

if (parseInt(props.item.apiVersion, 10) === 6) {
  loadCachedSession();

  // Set up auto-update method for the scheduler
  autoUpdateMethod = fetchStatus;
} else {
  // Set up auto-update method for the scheduler
  autoUpdateMethod = fetchStatus_v5;
}
// Initial data fetch
autoUpdateMethod();
</script>
