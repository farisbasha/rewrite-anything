<template>
  <a
    aria-label="Toggle dark mode"
    class="navbar-item"
    @mousedown.prevent
    @click="toggleTheme()"
  >
    <i
      :class="`${faClasses[mode]}`"
      class="fa-fw"
      :title="`${titles[mode]}`"
    ></i>
  </a>
</template>

<script setup>
import { ref, watch } from "vue";

// The registered name differs from the file name (comp.07)
defineOptions({ name: "Darkmode" });

const props = defineProps({
  defaultValue: String,
});
const emit = defineEmits(["updated"]);

const isDark = ref(null);
const faClasses = ref(null);
const titles = ref(null);
const mode = ref(null);

function defaultMode() {
  switch (props.defaultValue) {
    case "light":
      return 1;
    case "dark":
      return 2;
    default:
      return 0;
  }
}

function toggleTheme() {
  mode.value = (mode.value + 1) % 3;
  if (mode.value === 0 || mode.value === defaultMode()) {
    localStorage.removeItem("overrideDark");
  } else {
    localStorage.overrideDark = mode.value === 2;
  }

  isDark.value = getIsDark();
  emit("updated", isDark.value);
  document.activeElement?.blur();
}

function getIsDark() {
  const values = [
    matchMedia("(prefers-color-scheme: dark)").matches,
    false,
    true,
  ];
  return values[mode.value];
}

function watchIsDark() {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    isDark.value = getIsDark();
    emit("updated", isDark.value);
  });
}

// A watcher on a prop needs a getter (watch.05)
watch(
  () => props.defaultValue,
  () => {
    if (!("overrideDark" in localStorage)) {
      mode.value = defaultMode();
      isDark.value = getIsDark();
      emit("updated", isDark.value);
    }
  },
);

// created
faClasses.value = ["fas fa-adjust", "fas fa-circle", "far fa-circle"];
titles.value = ["Auto-switch", "Light theme", "Dark theme"];
mode.value = 0;
if ("overrideDark" in localStorage) {
  // Light theme is 1 and Dark theme is 2
  mode.value = JSON.parse(localStorage.overrideDark) ? 2 : 1;
} else {
  mode.value = defaultMode();
}
isDark.value = getIsDark();
emit("updated", isDark.value);
watchIsDark();
</script>
