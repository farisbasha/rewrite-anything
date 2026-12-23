<template>
  <i v-if="!isUrl" :style="$attrs.style" :class="[$attrs.class, icon]"></i>
  <i
    v-else-if="mask"
    :style="[$attrs.style, mask]"
    :class="[$attrs.class, 'icon-url']"
  ></i>
</template>

<script setup>
import { computed } from "vue";

defineOptions({ name: "Icon", inheritAttrs: false });

const props = defineProps({
  icon: {
    type: String,
    required: true,
  },
});

const isUrl = computed(() => `${props.icon}`.includes("/"));
const mask = computed(() => {
  try {
    const url = new URL(props.icon, document.baseURI).href;
    return { "--icon-url": `url(${JSON.stringify(url)})` };
  } catch {
    return null;
  }
});
</script>
