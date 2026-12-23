<template>
  <img v-if="url" :src="url" :alt="alt" />
</template>

<script setup>
import { computed } from "vue";
import { useTheme } from "@/composables/useTheme.js";

defineOptions({ name: "Logo" });

const props = defineProps({
  src: {
    type: [String, Object],
    required: true,
  },
  alt: {
    type: String,
    required: true,
  },
});

const { themeVariant } = useTheme();

const url = computed(() => themeVariant(props.src, props.alt));
</script>
