<template>
  <Generic :item="item" :badges="badges">
    <template v-if="versionstring && !serverError" #subtitle>
      {{ displayVersion(versionstring) }}
      <i
        v-for="icon in visibleIcons"
        :key="icon.key"
        class="state"
        :class="icon.class"
      ></i>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayVersion } from "@/utils/format.js";

// Key doubles as the data key its response lands on.
const endpoints = {
  status: "/api/v1/status",
  // allavailable counts partially available too; results is a total, so take is moot.
  media: "/api/v1/media?filter=allavailable",
  requests: "/api/v1/request/count",
  issues: "/api/v1/issue/count",
};

// Subtitle icons; key is also the status flag each one reads.
const icons = [
  { key: "updateAvailable", class: "fa-solid fa-circle-arrow-up" },
  { key: "restartRequired", class: "fa-solid fa-recycle" },
];

// Count reads the response landed by `from`.
const counters = [
  {
    key: "media",
    label: "Available media",
    tone: "success",
    cap: false,
    from: "media",
    count: (data) => data?.pageInfo?.results,
  },
  {
    key: "pending",
    label: "Pending requests",
    tone: "info",
    from: "requests",
    count: (data) => data?.pending,
  },
  {
    key: "processing",
    label: "Processing requests",
    tone: "accent",
    from: "requests",
    count: (data) => data?.processing,
  },
  {
    key: "issues",
    label: "Open issues",
    tone: "warning",
    from: "issues",
    count: (data) => data?.open,
  },
];

defineOptions({ name: "Seerr" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, isValueShown, connectionBadge, start } =
  useService(props, { name: "Seerr" });

const status = ref(null);
const requests = ref(null);
const issues = ref(null);
const media = ref(null);

// The four data fields, looked up by name (from / key)
const dataRefs = { status, requests, issues, media };

const badges = computed(() => {
  return [
    ...counters.map(({ count, from, ...badge }) => ({
      ...badge,
      value: count(dataRefs[from].value),
    })),
    connectionBadge(),
  ];
});
const versionstring = computed(() => {
  return status.value?.version;
});
const visibleIcons = computed(() => {
  return icons.filter(
    (icon) => isValueShown(icon.key) && status.value?.[icon.key] === true,
  );
});

function fetchData() {
  const headers = { "X-Api-Key": props.item.apikey };
  const keys = Object.keys(endpoints).filter(
    (key) =>
      key === "status" ||
      counters.some(
        (counter) => counter.from === key && isValueShown(counter.key),
      ),
  );

  return load(
    ...keys.map((key) =>
      fetch(endpoints[key], { headers }).then((data) => {
        dataRefs[key].value = data;
      }),
    ),
  );
}

start({ fetchData });
</script>

<style scoped lang="scss">
.state {
  margin-left: 0.2em;
}
</style>
