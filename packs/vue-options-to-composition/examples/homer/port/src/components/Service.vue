<template>
  <Generic v-if="isGeneric" :item="item"></Generic>
  <component :is="component" v-else :item="item" :proxy="proxy"></component>
</template>

<script setup>
import { computed, defineAsyncComponent } from "vue";
import errorComponent from "./services/_error.vue";

defineOptions({ name: "Service" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const isGeneric = computed(
  () => defaultService === (props.item.type || defaultService),
);
const component = computed(() =>
  defineAsyncComponent({
    loader: async () => {
      const load = services[`./services/${props.item.type}.vue`];
      if (!load) throw Error(`Unknown service type: ${props.item.type}`);
      return load();
    },
    errorComponent: errorComponent,
    timeout: 3000,
  }),
);
</script>

<script>
// Module scope, evaluated once like the original's top of file (a plain <script> next to <script setup>).
const defaultService = "Generic";
const services = import.meta.glob([
  "./services/*.vue",
  "!./services/Generic.vue",
  "!./services/_error.vue",
]);
</script>
