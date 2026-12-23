<template>
  <Generic :item="item" :badges="badges">
    <template v-if="line.length" #subtitle>
      <span
        v-for="(metric, index) in line"
        :key="metric.key"
        :title="metric.label"
      >
        <span v-if="index" class="mx-1"> | </span>
        <i :class="metric.icon"></i> {{ metric.value }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayPercent } from "@/utils/format.js";

const BATTERY_LEVELS = ["empty", "quarter", "half", "three-quarters", "full"];

const METRICS = [
  {
    key: "pv",
    path: ".pvPower",
    label: "Solar power",
    icon: "fa-solid fa-solar-panel",
    unit: "W",
  },
  {
    key: "home",
    path: ".homePower",
    label: "Home power",
    icon: "fa-solid fa-house",
    unit: "W",
  },
  {
    key: "grid",
    path: ".grid.power",
    label: "Grid power",
    icon: "fa-solid fa-plug",
    unit: "W",
  },
  {
    key: "soc",
    path: ".battery.soc",
    label: "Battery charge",
    icon: (soc) =>
      `fa-solid fa-battery-${BATTERY_LEVELS[Math.min(Math.round(soc / 25), 4)]}`,
    unit: "%",
  },
  {
    key: "battery",
    path: ".battery.power",
    label: "Battery power",
    icon: "fa-solid fa-car-battery",
    unit: "W",
  },
  {
    key: "co2",
    path: ".tariffCo2",
    label: "Grid CO₂ intensity",
    icon: "fa-solid fa-leaf",
    unit: "g/kWh",
  },
];

const LINE = ["pv", "home", "battery", "grid", "co2"];

const STATE_QUERY = `{${METRICS.map(({ key, path }) => `${key}:(${path}?//null)`).join(",")}}`;

defineOptions({ name: "Evcc" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, isValueShown, connectionBadge, start } =
  useService(props, { name: "Evcc" });

const state = ref(null);

const metrics = computed(() => {
  if (serverError.value || !state.value) {
    return {};
  }
  return Object.fromEntries(
    METRICS.flatMap(({ key, label, icon, unit }) => {
      const value = state.value[key];
      if (!isValueShown(key) || typeof value !== "number") {
        return [];
      }
      return [
        [
          key,
          {
            key,
            label,
            icon: typeof icon === "function" ? icon(value) : icon,
            value: `${createValueString(value, unit)}`,
          },
        ],
      ];
    }),
  );
});
const line = computed(() => {
  return LINE.map((key) => metrics.value[key]).filter(Boolean);
});
const badges = computed(() => {
  return [
    {
      key: "soc",
      label: "Battery charge",
      value: metrics.value.soc?.value ?? null,
    },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/api/state?jq=${encodeURIComponent(STATE_QUERY)}`).then((s) => {
      if (!Object.values(s).some((v) => typeof v === "number")) {
        throw new Error("No EVCC power data in the response");
      }
      state.value = s;
    }),
  );
}

function createValueString(value, unit) {
  if (unit === "%") {
    return displayPercent(value, 0);
  }
  const kilowattConversionThreshold = Number.isInteger(
    props.item.kilowattConversionThreshold,
  )
    ? props.item.kilowattConversionThreshold
    : 1000;

  if (unit === "W" && Math.abs(value) >= kilowattConversionThreshold) {
    value = value / 1000;
    value = Math.round(value * 10) / 10;
    unit = "k" + unit;
  } else {
    value = Math.round(value);
  }
  return value + " " + unit;
}

start({ fetchData });
</script>
