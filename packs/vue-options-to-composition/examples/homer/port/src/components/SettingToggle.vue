<template>
  <a class="navbar-item" @mousedown.prevent @click.prevent="toggleSetting()">
    <span><i :class="['fas', 'fa-fw', value ? icon : secondaryIcon]"></i></span>
    <slot></slot>
  </a>
</template>

<script setup>
import { ref, watch } from "vue";

defineOptions({ name: "SettingToggle" });

const props = defineProps({
  name: String,
  icon: String,
  iconAlt: String,
  defaultValue: Boolean,
});
const emit = defineEmits(["updated"]);

const secondaryIcon = ref(null);
const value = ref(true);

function toggleSetting() {
  value.value = !value.value;
  if (value.value === props.defaultValue) {
    localStorage.removeItem(props.name);
  } else {
    localStorage[props.name] = value.value;
  }
  emit("updated", value.value);
  document.activeElement?.blur();
}

// A watcher on a prop needs a getter (watch.05)
watch(
  () => props.defaultValue,
  (newValue) => {
    if (!(props.name in localStorage)) {
      value.value = newValue;
      emit("updated", newValue);
    }
  },
);

// created
secondaryIcon.value = props.iconAlt || props.icon;

if (props.name in localStorage) {
  value.value = JSON.parse(localStorage[props.name]);
} else {
  value.value = props.defaultValue;
}

emit("updated", value.value);
</script>
