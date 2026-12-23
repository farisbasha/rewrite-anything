<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :status="status"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

const API = "/proxy/network/integration/v1";
const DEVICE_BADGES = ["online", "offline", "other"];
const OFFLINE_STATES = ["OFFLINE", "CONNECTION_INTERRUPTED", "ISOLATED"];
const countIn = (devices, states) =>
  devices.data.filter((device) => states.includes(device.state)).length;

defineOptions({ name: "UniFi" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const {
  serverError,
  load,
  fetch,
  isValueShown,
  optional,
  connectionBadge,
  start,
} = useService(props, { name: "UniFi" });

const siteId = ref(null);
const clients = ref(null);
const online = ref(null);
const offline = ref(null);
const other = ref(null);
const internet = ref(null);
const versionstring = ref(null);

const status = computed(() => {
  if (serverError.value || internet.value === null) {
    return null;
  }
  return { state: internet.value ? "online" : "offline", label: null };
});
const badges = computed(() => {
  return [
    {
      key: "clients",
      label: "Clients",
      value: clients.value,
      tone: "info",
      cap: false,
    },
    {
      key: "online",
      label: "Online devices",
      value: online.value,
      tone: "success",
      cap: false,
    },
    {
      key: "offline",
      label: "Offline devices",
      value: offline.value,
      tone: "danger",
    },
    {
      key: "other",
      label: "Other devices (updating, adopting, etc.)",
      value: other.value,
      tone: "neutral",
      cap: false,
    },
    connectionBadge(),
  ];
});

function fetchData() {
  const headers = { "X-Api-Key": props.item.apikey };
  const requests = [fetchCounts(headers)];

  if (isValueShown("internet")) {
    requests.push(
      optional(fetch("/api/system")).then((system) => {
        internet.value = system?.hasInternet ?? null;
      }),
    );
  }

  if (!props.item.subtitle) {
    requests.push(
      fetch(`${API}/info`, { headers }).then((info) => {
        versionstring.value = info.applicationVersion;
      }),
    );
  }

  return load(...requests);
}
async function fetchCounts(headers) {
  siteId.value ??= await findSiteId(headers);
  const site = `${API}/sites/${siteId.value}`;
  const showDevices = DEVICE_BADGES.some((key) => isValueShown(key));

  const [clientsResponse, devices] = await Promise.all([
    isValueShown("clients") && fetch(`${site}/clients?limit=1`, { headers }),
    showDevices && fetch(`${site}/devices?limit=200`, { headers }),
  ]);
  clients.value = clientsResponse ? clientsResponse.totalCount : null;

  if (devices) {
    online.value = countIn(devices, ["ONLINE"]);
    offline.value = countIn(devices, OFFLINE_STATES);
    other.value = devices.data.length - online.value - offline.value;
  }
}
async function findSiteId(headers) {
  const name = props.item.site || "default";
  const sites = await fetch(
    `${API}/sites?filter=internalReference.eq('${name}')`,
    { headers },
  );
  const site = sites.data.find((entry) => entry.internalReference === name);
  if (!site) {
    throw new Error(`No UniFi site "${name}"`);
  }
  return site.id;
}

start({ fetchData });
</script>
