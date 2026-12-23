<template>
  <Generic :item="item" :subtitle="embyCount" :status="reachabilityStatus()" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

const LIBRARY_STATS = {
  music: (counts) =>
    `${displayCount(counts.SongCount, "song")}, ${displayCount(counts.AlbumCount, "album")}`,
  movies: (counts) => displayCount(counts.MovieCount, "movie"),
  series: (counts) =>
    `${displayCount(counts.EpisodeCount, "ep")}, ${displayCount(counts.SeriesCount, "series", "series")}`,
};

defineOptions({ name: "Emby" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Emby" },
);

const counts = ref(null);

const libraryTypes = computed(() => {
  return [].concat(props.item.libraryType ?? []);
});
const embyCount = computed(() => {
  const types = libraryTypes.value;
  if (
    !types.length ||
    types.some((type) => !Object.hasOwn(LIBRARY_STATS, type))
  ) {
    return `wrong library type 💀`;
  }
  if (serverError.value || !counts.value) {
    return null;
  }
  return types.map((type) => LIBRARY_STATS[type](counts.value)).join(", ");
});

function fetchData() {
  return load(
    fetch("/System/info/public").then((info) => {
      if (!info?.Id) {
        throw new Error("Unexpected answer from /System/info/public");
      }
      if (props.item.subtitle) {
        return;
      }
      return fetch("/items/counts", {
        headers: authHeaders(info),
      }).then((c) => {
        counts.value = c;
      });
    }),
  );
}

// Jellyfin 12 no longer accepts X-Emby-Token.
function authHeaders(serverInfo) {
  const isJellyfin12OrNewer =
    serverInfo?.ProductName?.toLowerCase().includes("jellyfin") &&
    parseInt(serverInfo.Version, 10) >= 12;

  const legacyAuth = props.item.legacyAuth ?? !isJellyfin12OrNewer;

  return legacyAuth
    ? { "X-Emby-Token": props.item.apikey }
    : { Authorization: `MediaBrowser Token="${props.item.apikey}"` };
}

start({ fetchData });
</script>
