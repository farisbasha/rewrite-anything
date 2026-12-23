<template>
  <Generic :item="item" :badges="badges">
    <template v-if="!serverError && dl !== null" #subtitle>
      <span class="is-family-monospace mr-3">
        <i class="fas fa-download"></i> {{ downRate }}
      </span>
      <span class="is-family-monospace">
        <i class="fas fa-upload"></i> {{ upRate }}
      </span>
    </template>
  </Generic>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayRate } from "@/utils/format.js";

// card-contract: off fetch -- XML-RPC on a separate host, which needs its own POST transport
defineOptions({ name: "RTorrent" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

// `fetch` is not taken from useService: getXml below calls the global fetch
const { serverError, load, requireConfig, connectionBadge, start } = useService(
  props,
  { name: "RTorrent" },
);

// Properties for download, upload, torrent count and errors.
const dl = ref(null);
const ul = ref(null);
const count = ref(null);

// Computed properties for the rate labels.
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
      value: count.value,
      tone: "neutral",
      cap: false,
    },
    connectionBadge(),
  ];
});

function fetchData() {
  if (!requireConfig("xmlrpc")) {
    return;
  }

  return load(
    getRate("throttle.global_up.rate").then((ul_) => (ul.value = ul_)),
    getRate("throttle.global_down.rate").then((dl_) => (dl.value = dl_)),
    getCount(),
  );
}
// Fetch a numeric value from the XML-RPC service by requesting
// the specified method name and parsing the XML. The response
// is expected to adhere to the structure of a single numeric
// value.
async function getRate(methodName) {
  return getXml(methodName).then((xml) =>
    parseInt(xml.getElementsByTagName("value")[0].firstChild.textContent, 10),
  );
}
// Fetch the numer of torrents by requesting the download list
// and counting the number of entries therein.
async function getCount() {
  return getXml("download_list").then((xml) => {
    const arrayEl = xml.getElementsByTagName("array");
    count.value = arrayEl ? arrayEl[0].getElementsByTagName("value").length : 0;
  });
}
// Perform a call to the XML-RPC service and parse the response
// as XML, which is then returned.
async function getXml(methodName) {
  const headers = { "Content-Type": "text/xml" };

  if (props.item.username && props.item.password) {
    headers["Authorization"] = `${props.item.username}:${props.item.password}`;
  }

  return fetch(`${props.item.xmlrpc.replace(/\/$/, "")}/RPC2`, {
    method: "POST",
    headers,
    body: `<methodCall><methodName>${methodName}</methodName></methodCall>`,
  })
    .then((response) => {
      if (!response.ok) {
        throw Error(response.statusText);
      }

      return response.text();
    })
    .then((text) =>
      Promise.resolve(new DOMParser().parseFromString(text, "text/xml")),
    );
}

start({ fetchData });
</script>
