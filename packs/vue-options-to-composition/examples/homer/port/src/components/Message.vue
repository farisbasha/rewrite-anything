<template>
  <div v-if="show" class="block" :class="{ 'is-contained': contained }">
    <article class="message" :class="message.style">
      <div v-if="message.title || message.icon" class="message-header">
        <p>
          <Icon v-if="message.icon" class="fa-fw" :icon="message.icon" />
          {{ message.title }}
        </p>
      </div>
      <div
        v-if="message.content"
        class="message-body"
        v-html="message.content"
      ></div>
    </article>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import fetchOptions from "@/utils/fetchOptions.js";
import sanitizeHtml from "@/utils/sanitizeHtml.js";
import { readJsonField, readJsonValue } from "@/utils/json.js";
import updateScheduler from "@/utils/updateScheduler.js";
import { schedulerKey } from "@/composables/useService.js";
import Icon from "./Icon.vue";

const isSpec = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

defineOptions({ name: "Message" });

const props = defineProps({
  item: Object,
});

const message = ref({});
// What the scheduler is given in place of `this` (mixin.06)
const key = schedulerKey("Message", () => props.item);

const show = computed(() => message.value.title || message.value.content);
const contained = computed(
  () => props.item?.url && props.item.sanitize !== false,
);

async function getMessage() {
  const item = props.item;
  if (!item?.url) {
    return;
  }

  let fetchedMessage = await downloadMessage(item.url);

  // A page switch during the fetch makes this response obsolete (state.07: both sides are the prop).
  if (item !== props.item) {
    return;
  }

  if (item.mapping) {
    fetchedMessage = mapRemoteMessage(fetchedMessage);
  }

  if (fetchedMessage.content && item.sanitize !== false) {
    const { html, removed } = sanitizeHtml(fetchedMessage.content);
    fetchedMessage.content = html || null;
    if (removed.length) {
      console.warn(
        `XSS protection removed potentially unsafe HTML from the message at ${item.url}:`,
        removed.join(", "),
      );
    }
  }

  // keep the original config value if no value is provided by the endpoint
  for (const prop of ["title", "style", "content", "icon"]) {
    if (prop in fetchedMessage && fetchedMessage[prop] !== null) {
      message.value[prop] = fetchedMessage[prop];
    }
  }
}

// Never rejects, so a failing endpoint cannot break the refresh loop.
async function downloadMessage(url) {
  try {
    const response = await fetch(
      url,
      fetchOptions({
        item: props.item,
        init: { headers: { Accept: "application/json" } },
      }),
    );

    if (!response.ok) {
      throw new Error(`${response.status} error`);
    }

    const fetched = await response.json();
    return fetched instanceof Object ? fetched : {};
  } catch (error) {
    console.warn(`Failed to fetch message from ${url}:`, error);
    return {};
  }
}

function mapRemoteMessage(fetched) {
  const mapped = {};
  for (const [prop, field] of Object.entries(props.item.mapping)) {
    const value = mapField(fetched, field);
    if (value) {
      mapped[prop] = value;
    }
  }
  return mapped;
}

function mapField(fetched, field) {
  if (isSpec(field)) {
    return readJsonValue(fetched, field.value, field.where, field.format);
  }
  const value = readJsonField(fetched, field);
  return value === undefined && String(field).includes("{")
    ? readJsonValue(fetched, field)
    : value;
}

function updateInterval(item) {
  let intervalKey = "updateIntervalMs";
  if (
    !Object.hasOwn(item, intervalKey) &&
    Object.hasOwn(item, "refreshInterval")
  ) {
    console.info(
      `[LEGACY] The message uses "refreshInterval", the old name of "${intervalKey}". Both work.`,
    );
    intervalKey = "refreshInterval";
  }
  return parseInt(item[intervalKey], 10) || 0;
}

// A page switch rebuilds the config and replaces this prop, so the endpoint has to be queried again, not just reset to the
// config value. `immediate`, or the first message is never loaded (watch.03); a getter for the prop (watch.05).
watch(
  () => props.item,
  (item) => {
    updateScheduler.unregister(key);
    message.value = { ...item };
    getMessage();

    const interval = item?.url ? updateInterval(item) : 0;
    if (interval > 0) {
      updateScheduler.register(key, interval, getMessage);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  updateScheduler.unregister(key);
});
</script>
