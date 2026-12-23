<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "Plex" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { load, fetch, connectionBadge, start } = useService(props, {
  name: "Plex",
});

const streams = ref(null);
const series = ref(null);
const movies = ref(null);
const warnings = ref(null);
const errors = ref(null);

const badges = computed(() => {
  return [
    {
      key: "streams",
      label: "Active Streams",
      value: streams.value,
      tone: "info",
    },
    {
      key: "series",
      label: "Total Series",
      value: series.value,
      tone: "accent",
      cap: false,
    },
    {
      key: "movies",
      label: "Total Movies",
      value: movies.value,
      tone: "success",
      cap: false,
    },
    {
      key: "warnings",
      label: "Warning",
      value: warnings.value,
      tone: "warning",
    },
    { key: "errors", label: "Error", value: errors.value, tone: "danger" },
    connectionBadge(),
  ];
});

function fetchData() {
  return load(
    fetch(`/status/sessions?X-Plex-Token=${props.item.token}`, {}, false).then(
      (str) => {
        const parser = new DOMParser();
        const xml = parser.parseFromString(str, "application/xml");
        const metadata = xml.getElementsByTagName("MediaContainer")[0];
        streams.value = metadata ? Number(metadata.getAttribute("size")) : 0;
      },
    ),
    fetch(`/library/sections?X-Plex-Token=${props.item.token}`, {}, false).then(
      (str) => {
        const parser = new DOMParser();
        const xml = parser.parseFromString(str, "application/xml");
        const directories = xml.getElementsByTagName("Directory");
        const seriesDirIds = [];
        const movieDirIds = [];
        for (let dir of directories) {
          if (dir.getAttribute("type") === "show") {
            seriesDirIds.push(dir.getAttribute("key"));
          } else if (dir.getAttribute("type") === "movie") {
            movieDirIds.push(dir.getAttribute("key"));
          }
        }
        let seriesCount = 0;
        let movieCount = 0;

        return Promise.all([
          Promise.all(
            seriesDirIds.map((seriesDirId) =>
              fetch(
                `/library/sections/${seriesDirId}/all?X-Plex-Token=${props.item.token}`,
                {},
                false,
              ).then((str) => {
                const xml = parser.parseFromString(str, "application/xml");
                seriesCount += xml.getElementsByTagName("Directory").length;
              }),
            ),
          ).then(() => {
            series.value = seriesCount;
          }),
          Promise.all(
            movieDirIds.map((movieDirId) =>
              fetch(
                `/library/sections/${movieDirId}/all?X-Plex-Token=${props.item.token}`,
                {},
                false,
              ).then((str) => {
                const xml = parser.parseFromString(str, "application/xml");
                movieCount += xml.getElementsByTagName("Video").length;
              }),
            ),
          ).then(() => {
            movies.value = movieCount;
          }),
        ]);
      },
    ),
  );
}

start({ fetchData });
</script>
