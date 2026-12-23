<template>
  <div class="search-bar">
    <form role="search">
      <label for="search" class="search-label"></label>
      <input
        id="search"
        ref="search"
        name="search"
        type="search"
        @input.stop="search($event.target.value)"
        @keydown.enter.exact.prevent="open()"
        @keydown.alt.enter.prevent="open('_blank')"
      />
    </form>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef } from "vue";

defineOptions({ name: "SearchInput" });

const props = defineProps({
  hotkey: {
    type: String,
    default: "/",
  },
});
const emit = defineEmits(["search-open", "search-cancel", "input"]);

// The template keeps `ref="search"`, which is also the name of a method the template calls: the element is read through
// useTemplateRef under another variable name (comp.04, comp.12).
const input = useTemplateRef("search");
// Set in mounted, never shown: not reactive (state.04)
let keyListener;

function open(target = null) {
  if (!input.value.value) {
    return;
  }
  emit("search-open", target);
}

function focus() {
  nextTick(() => {
    input.value.focus();
  });
}

function hasFocus() {
  return document.activeElement == input.value;
}

function setSearchURL(value) {
  const url = new URL(window.location);
  if (value === "") {
    url.searchParams.delete("search");
  } else {
    url.searchParams.set("search", value);
  }
  window.history.replaceState("search", null, url);
}

function cancel() {
  setSearchURL("");
  input.value.value = "";
  input.value.blur();
  emit("search-cancel");
}

function search(value) {
  setSearchURL(value);
  emit("input", value.toLowerCase());
}

onMounted(() => {
  keyListener = function (event) {
    if (!hasFocus() && event.key === props.hotkey) {
      event.preventDefault();
      focus();
    }
    if (event.key === "Escape") {
      cancel();
    }
  };
  document.addEventListener("keydown", keyListener);

  // fill search from get parameter.
  const value = new URLSearchParams(window.location.search).get("search");
  if (value) {
    input.value.value = value;
    search(value);
  }
  if (value !== null) {
    focus();
  }
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", keyListener);
  emit("search-cancel");
});
</script>

<style lang="scss" scoped></style>
