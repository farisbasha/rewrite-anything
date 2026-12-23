<template>
  <h2 :class="group.class">
    <Icon v-if="group.icon" class="fa-fw" :icon="group.icon" />
    <div v-else-if="group.logo" class="group-logo">
      <figure class="image is-48x48">
        <Logo :src="group.logo" :alt="`${group.name} logo`" />
      </figure>
    </div>
    {{ group.name }}
  </h2>
</template>

<script setup>
import Logo from "./Logo.vue";
import Icon from "./Icon.vue";

defineOptions({ name: "GroupHeader" });

defineProps({
  group: {
    type: Object,
    required: true,
  },
});
</script>
