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

defineOptions({ name: "QBittorrent" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "QBittorrent",
});

const dl = ref(null);
const ul = ref(null);
const count = ref(null);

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
      label: "Torrents",
      value: serverError.value ? null : count.value,
      tone: "neutral",
      cap: false,
    },
    connectionBadge(),
  ];
});
const headers = computed(() => {
  return props.item.apikey
    ? { Authorization: `Bearer ${props.item.apikey}` }
    : {};
});

function fetchData() {
  const headers_ = headers.value;
  return load(
    fetch("/api/v2/torrents/info", { headers: headers_ }).then((body) => {
      count.value = body.length;
    }),
    fetch("/api/v2/transfer/info", { headers: headers_ }).then((body) => {
      dl.value = body.dl_info_speed;
      ul.value = body.up_info_speed;
    }),
  );
}

start({ fetchData });
</script>
