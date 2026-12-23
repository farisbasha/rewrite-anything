<template>
  <Generic :item="weatherItem" :badges="badges">
    <template v-if="icon && !serverError" #icon>
      <div class="card-icon" :class="item.background">
        <figure class="image">
          <img
            :src="`https://openweathermap.org/img/wn/${icon}@2x.png`"
            :alt="conditions"
            :title="conditions"
          />
        </figure>
      </div>
    </template>
    <template v-if="!serverError && temp !== null" #subtitle>
      <span>{{ temperature }}</span>
      <span class="location-time">{{ locationTime }}</span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayTemperature } from "@/utils/format.js";

const CLOCK_TICK_MS = 15 * 1000;

// card-contract: off fetch -- a third-party public API, which must not receive the proxy or item headers
// The custom option `autoUpdate: false` becomes an option of the composable (mixin.07)
defineOptions({ name: "OpenWeather" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, connectionBadge, start } = useService(props, {
  name: "OpenWeather",
  autoUpdate: false,
});

const id = ref(null);
const icon = ref(null);
const name = ref(null);
const temp = ref(null);
const conditions = ref(null);
const timezoneOffset = ref(0);
const now = ref(Date.now());
// Set in mounted, never shown: not reactive (state.04)
let clock;

const badges = computed(() => [connectionBadge()]);
const weatherItem = computed(() => {
  const item = { ...props.item };
  delete item.background;
  item.name = name.value ?? props.item.name;
  item.url = id.value ? `https://openweathermap.org/city/${id.value}` : "";
  return item;
});
const temperature = computed(() => {
  let unit = "K";
  if (props.item.units === "metric") {
    unit = "°C";
  } else if (props.item.units === "imperial") {
    unit = "°F";
  }
  return displayTemperature(temp.value, unit);
});
const locationTime = computed(() => calcTime(timezoneOffset.value, now.value));

function fetchData() {
  let locationQuery;

  // Use location ID if specified, otherwise retrieve value from location (name).
  if (props.item.locationId) {
    locationQuery = `id=${props.item.locationId}`;
  } else {
    locationQuery = `q=${props.item.location}`;
  }

  const apiKey = props.item.apikey || props.item.apiKey;

  let url = `https://api.openweathermap.org/data/2.5/weather?${locationQuery}&appid=${apiKey}&units=${props.item.units}`;
  if (props.item.endpoint) {
    url = props.item.endpoint;
  }

  return load(
    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(response.statusText);
        }
        return response.json();
      })
      .then((weather) => {
        id.value = weather.id;
        name.value = weather.name;
        temp.value = Number(weather.main.temp);
        icon.value = weather.weather[0].icon;
        conditions.value = weather.weather[0].description;
        timezoneOffset.value = weather.timezone;
      }),
  );
}

function calcTime(offset, nowMs) {
  const localTime = new Date(nowMs);
  const utcTime = localTime.getTime() + localTime.getTimezoneOffset() * 60000;
  const calculatedTime = new Date(utcTime + 1000 * offset);
  return calculatedTime.toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

start({ fetchData });

onMounted(() => {
  clock = setInterval(() => {
    now.value = Date.now();
  }, CLOCK_TICK_MS);
});

onBeforeUnmount(() => {
  clearInterval(clock);
});
</script>

<style scoped lang="scss">
// Add a border around the weather image.
// Otherwise the image is not always distinguishable.
.card-icon {
  &.circle,
  &.square {
    background-color: #e4e4e4;
  }

  &.circle {
    border-radius: 90%;
  }
}

.dark .card-icon {
  &.circle,
  &.square {
    background-color: #909090;
  }
}

//Location Time
.location-time {
  margin-left: 20px;
}
</style>
