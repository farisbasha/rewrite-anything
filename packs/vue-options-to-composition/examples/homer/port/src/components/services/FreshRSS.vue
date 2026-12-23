<template>
  <Generic :item="item" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";

defineOptions({ name: "FreshRSS" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, connectionBadge, start } = useService(props, {
  name: "FreshRSS",
});

const subscriptions = ref(0);
const unread = ref(0);
// Not declared in the original's data: set on first fetch, plain variable (state.04)
let auth;

const badges = computed(() => {
  return [
    {
      key: "subscriptions",
      label: "Subscriptions",
      value: subscriptions.value,
      tone: "info",
      cap: false,
    },
    {
      key: "unread",
      label: "Unread",
      value: unread.value,
      tone: "warning",
      cap: false,
    },
    connectionBadge(),
  ];
});

async function fetchData() {
  if (!auth) {
    await load(
      fetch(
        `/api/greader.php/accounts/ClientLogin?Email=${encodeURIComponent(props.item.username)}&Passwd=${encodeURIComponent(props.item.password)}`,
        { method: "GET" },
        false,
      ).then((body) => {
        const match = body.match(/^Auth=(\S+)/m);
        if (!match) {
          throw new Error("FreshRSS login returned no auth token");
        }
        auth = match[1];
      }),
    );

    if (serverError.value) {
      return;
    }
  }

  const headers = {
    Authorization: `GoogleLogin auth=${auth}`,
  };

  return load(
    fetch(`/api/greader.php/reader/api/0/subscription/list?output=json`, {
      headers,
    }).then((subscription) => {
      subscriptions.value = subscription.subscriptions.length;
    }),
    fetch(`/api/greader.php/reader/api/0/unread-count?output=json`, {
      headers,
    }).then((unreadcount) => {
      unread.value = unreadcount.max;
    }),
  );
}

start({ fetchData });
</script>
