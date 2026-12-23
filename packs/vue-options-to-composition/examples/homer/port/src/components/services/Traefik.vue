<template>
  <Generic
    :item="item"
    :subtitle="displayVersion(versionstring)"
    :status="reachabilityStatus()"
    :badges="badges"
  />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

// Protocol sections nest categories; certificates is a flat {total, warnings, errors}.
const PROTOCOLS = ["http", "tcp", "udp"];
const CATEGORIES = ["routers", "services", "middlewares"];

// Indicator badges; key doubles as the hide key.
const COUNTERS = [
  { key: "routers", label: "Routers", tone: "success", cap: false },
  { key: "services", label: "Services", tone: "info", cap: false },
  { key: "middlewares", label: "Middlewares", tone: "accent", cap: false },
  { key: "certificates", label: "Certificates", tone: "success", cap: false },
  { key: "warnings", label: "Warnings", tone: "warning" },
  { key: "errors", label: "Errors", tone: "danger" },
];

defineOptions({ name: "Traefik" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, isValueShown, reachabilityStatus, start } = useService(
  props,
  { name: "Traefik" },
);

const overview = ref(null);
const versionstring = ref(null);

const counts = computed(() => {
  if (!overview.value) {
    return {};
  }

  const totals = Object.fromEntries(COUNTERS.map(({ key }) => [key, 0]));
  const entries = [
    ...PROTOCOLS.flatMap((protocol) =>
      CATEGORIES.map((category) => [
        category,
        overview.value[protocol]?.[category],
      ]),
    ),
    ["certificates", overview.value.certificates],
  ];

  for (const [key, entry] of entries) {
    totals[key] += entry?.total || 0;
    totals.warnings += entry?.warnings || 0;
    totals.errors += entry?.errors || 0;
  }
  return totals;
});
const badges = computed(() => {
  return COUNTERS.map((counter) => ({
    ...counter,
    value: counts.value[counter.key],
  }));
});

function fetchData() {
  let headers = {};
  if (props.item.basic_auth) {
    const encodedCredentials = btoa(props.item.basic_auth);
    headers["Authorization"] = `Basic ${encodedCredentials}`;
  }

  const requests = [
    fetch("/api/version", { headers }).then((response) => {
      versionstring.value = response.Version;
    }),
  ];

  if (COUNTERS.some(({ key }) => isValueShown(key))) {
    requests.push(
      fetch("/api/overview", { headers }).then((overview_) => {
        overview.value = overview_;
      }),
    );
  }

  return load(...requests);
}

start({ fetchData });
</script>
