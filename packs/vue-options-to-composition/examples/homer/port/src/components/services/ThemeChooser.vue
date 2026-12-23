<template>
  <Generic :item="item">
    <template #subtitle>
      <div class="select is-small">
        <select v-model="theme" @change="switchTheme">
          <option value="" disabled selected>Available themes</option>
          <option value="theme-classic">classic</option>
          <option value="theme-neon">neon</option>
          <option value="theme-walkxcode">walkxcode</option>
        </select>
      </div>
    </template>
  </Generic>
</template>

<script>
// Module scope, shared by every ThemeChooser like in the original (a plain <script> next to <script setup>).
let currentTheme;
const app = document.getElementById("app");
</script>

<script setup>
import { ref } from "vue";

defineOptions({ name: "ThemeChooser" });

defineProps({
  item: Object,
});

const theme = ref(null);

function switchTheme() {
  app.classList.replace(currentTheme, theme.value);
  currentTheme = theme.value;
}

// created
currentTheme = Array.from(app.classList).filter((word) =>
  word.startsWith("theme-"),
)[0];
theme.value = currentTheme === "theme-default" ? "theme-classic" : currentTheme;
</script>

<style scoped lang="scss">
// Bulma sizes its controls at 2.5em, which overflows the card under the title.
.select {
  --bulma-control-height: 1.5rem;
  --bulma-control-padding-vertical: 0;
  --bulma-control-padding-horizontal: 0.5em;
}

select {
  color: var(--text);
  background-color: var(--card-background);
}
</style>
