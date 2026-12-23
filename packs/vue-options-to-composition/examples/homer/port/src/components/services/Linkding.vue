<template>
  <Generic
    v-if="serverError && !bookmarks.length"
    v-bind="$attrs"
    :item="item"
    :status="reachabilityStatus()"
  />
  <template v-else>
    <Generic
      v-for="bookmark in bookmarks"
      :key="bookmark.url"
      v-bind="$attrs"
      :item="bookmark"
    />
  </template>
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

const SHARED_OPTIONS = ["target", "tagstyle", "background"];

// card-contract: off structure -- one card per bookmark, each given the classes Homer puts on the card through $attrs
// inheritAttrs: false, and the template keeps v-bind="$attrs" (comp.07, comp.08)
defineOptions({ name: "Linkding", inheritAttrs: false });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, reachabilityStatus, start } = useService(
  props,
  { name: "Linkding" },
);

const bookmarks = ref([]);

const calculatedLimit = computed(() => {
  const limit = parseInt(props.item.limit) || 5;
  return Math.min(Math.max(limit, 1), 15);
});

function fetchData() {
  const headers = {
    Authorization: `Token ${props.item.token}`,
    Accept: "application/json",
  };
  const query = props.item.query
    ? `&q=${encodeURIComponent(props.item.query)}`
    : "";

  return load(
    fetch(`/api/bookmarks/?limit=${calculatedLimit.value}${query}`, {
      headers,
    }).then((response) => {
      bookmarks.value = response.results.map(bookmarkItem);
    }),
  );
}

function bookmarkItem(bookmark) {
  const shared = Object.fromEntries(
    SHARED_OPTIONS.map((key) => [key, props.item[key]]),
  );
  return {
    ...shared,
    name: bookmark.title || bookmark.website_title || bookmark.url,
    subtitle: bookmark.description || bookmark.website_description,
    url: bookmark.url,
    logo: bookmark.favicon_url || props.item.logo,
    icon: bookmark.favicon_url ? undefined : props.item.icon,
    tag: bookmark.tag_names.join(" #"),
  };
}

start({ fetchData });
</script>
