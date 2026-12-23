<template>
  <Generic :item="item" :badges="badges">
    <template v-if="!serverError && dl !== null" #subtitle>
      <span class="is-family-monospace mr-3">
        <i class="fas fa-download"></i>
        {{ downRate }}
      </span>
      <span class="is-family-monospace">
        <i class="fas fa-upload"></i>
        {{ upRate }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayRate } from "@/utils/format.js";

defineOptions({ name: "Transmission" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "Transmission",
});

const dl = ref(null);
const ul = ref(null);
const count = ref(null);
const sessionId = ref(null);

const downRate = computed(() => {
  return displayRate(dl.value);
});
const upRate = computed(() => {
  return displayRate(ul.value);
});
const badges = computed(() => {
  return [
    {
      key: "torrents",
      label: "Active torrents",
      value: count.value,
      tone: "neutral",
      cap: false,
    },
    connectionBadge(),
  ];
});

/**
 * Transmission answers 409 with a fresh session id whenever it rotates
 * one, so every call gets its own retry.
 * @param {string} method - The RPC method to call
 * @param {boolean} retried - Internal: guards against a retry loop
 * @returns {Promise<Object>} RPC response
 */
async function transmissionRequest(method, retried = false) {
  const options = getRequestHeaders(method);

  // Add session ID header if we have one
  if (sessionId.value) {
    options.headers["X-Transmission-Session-Id"] = sessionId.value;
  }

  try {
    return await fetch("transmission/rpc", options);
  } catch (error) {
    if (error.cause?.status === 409 && !retried) {
      const newSessionId = await readSessionId(error.cause);
      if (newSessionId) {
        sessionId.value = newSessionId;
        return transmissionRequest(method, true);
      }
    }
    throw error;
  }
}
// Cross-origin the header needs Access-Control-Expose-Headers, but the id
// is also in the body, which is always readable.
async function readSessionId(response) {
  const header = response.headers.get("X-Transmission-Session-Id");
  if (header) {
    return header;
  }
  const body = await response.text().catch(() => "");
  return body.match(/X-Transmission-Session-Id:\s*([^\s<]+)/)?.[1] ?? null;
}
function getRequestHeaders(method) {
  const options = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ method }),
  };

  if (props.item.auth) {
    options.headers["Authorization"] = `Basic ${btoa(props.item.auth)}`;
  }

  return options;
}
function fetchData() {
  return load(
    transmissionRequest("session-stats").then((statsResponse) => {
      if (statsResponse?.result !== "success") {
        throw new Error(
          `Transmission RPC failed: ${statsResponse?.result || "Unknown error"}`,
        );
      }

      const stats = statsResponse.arguments;
      dl.value = stats.downloadSpeed ?? 0;
      ul.value = stats.uploadSpeed ?? 0;
      count.value = stats.activeTorrentCount ?? 0;
    }),
  );
}

start({ fetchData });
</script>
