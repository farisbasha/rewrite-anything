<template>
  <Generic :item="item" :subtitle="subtitle" :status="status" :badges="badges">
    <template v-if="parts.length" #subtitle>
      <span v-for="(part, index) in parts" :key="index">
        <span v-if="index" class="mx-1"> | </span>
        <Icon v-if="part.icon" :icon="part.icon" /> {{ part.text }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { matches, readJsonValue } from "@/utils/json.js";
import Icon from "@/components/Icon.vue";

const STATES = [
  "online",
  "warning",
  "busy",
  "maintenance",
  "offline",
  "unknown",
];

const isObject = (value) => value !== null && typeof value === "object";

defineOptions({ name: "JSON" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, requireConfig, start } =
  useService(props, { name: "JSON" });

const response = ref(null);

const mapping = computed(() => {
  return isObject(props.item.mapping) ? props.item.mapping : {};
});
const loaded = computed(() => {
  return serverError.value === false && response.value !== null;
});
const subtitle = computed(() => {
  return (loaded.value && text(mapping.value.subtitle)) || null;
});
const parts = computed(() => {
  if (!loaded.value || !Array.isArray(mapping.value.subtitle)) {
    return [];
  }
  return mapping.value.subtitle
    .filter(isObject)
    .map(({ icon, value: spec, where, format }) => ({
      icon,
      text: text(spec, where, format),
    }))
    .filter((part) => part.text);
});
const status = computed(() => {
  if (!loaded.value) {
    return reachabilityStatus();
  }
  const rule = isObject(mapping.value.status)
    ? mapping.value.status
    : { value: mapping.value.status };
  const state = stateOf(rule);
  const label = text(rule.label, rule.where, rule.format);
  return { state, label: label || state };
});
const badges = computed(() => {
  const list = Array.isArray(mapping.value.badges)
    ? mapping.value.badges.filter(isObject)
    : [];
  return list.map((badge, index) => ({
    key: `badge${index + 1}`,
    label: badge.label,
    value: loaded.value ? badgeValue(badge) : null,
    tone: badge.tone ?? "info",
    cap: badge.cap,
    showZero: badge.showZero,
  }));
});

// Parameters/locals named `value` in the original shadow the `value` method: renamed so it stays callable.
function value(spec, where, format) {
  return readJsonValue(response.value, spec, where, format);
}
function text(spec, where, format) {
  return String(value(spec, where, format) ?? "").trim();
}
function badgeValue({ value: spec, where, format, showZero }) {
  const count = value(spec, where);
  return count === 0 && !showZero ? 0 : value(spec, where, format);
}
function stateOf(rule) {
  if (typeof rule.value !== "string") {
    return "online";
  }
  const current = value(rule.value, rule.where);
  const listed = STATES.filter(
    (state) => rule[state] !== undefined && rule[state] !== null,
  );
  if (!listed.length) {
    return current ? "online" : "offline";
  }
  const unlisted = listed.includes("online") ? "offline" : "online";
  return listed.find((state) => matches(rule[state], current)) ?? unlisted;
}
function fetchData() {
  if (!props.item.endpoint && !requireConfig("url")) {
    return;
  }
  return load(
    fetch("").then((r) => {
      response.value = r;
    }),
  );
}

start({ fetchData });
</script>
