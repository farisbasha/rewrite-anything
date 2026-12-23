<template>
  <Generic :item="item" :subtitle="mealtext || statsText" :badges="badges" />
</template>

<script setup>
import { computed, ref } from "vue";
import { useService } from "@/composables/useService.js";
import { displayCount } from "@/utils/format.js";

defineOptions({ name: "Mealie" });

const props = defineProps({
  item: Object,
  proxy: Object,
});

const { serverError, load, fetch, optional, connectionBadge, start } =
  useService(props, { name: "Mealie" });

const stats = ref(null);
const meal = ref(null);

const badges = computed(() => {
  return [connectionBadge()];
});
const mealtext = computed(() => {
  const name = meal.value?.[0]?.recipe?.name ?? meal.value?.[0]?.title;
  if (!serverError.value && name) {
    return `Today: ${name}`;
  }
  return null;
});
const statsText = computed(() => {
  if (!serverError.value && stats.value) {
    return `Happily keeping ${displayCount(stats.value.totalRecipes, "recipe")} organized`;
  }
  return null;
});

async function fetchData() {
  const headers = {
    Authorization: "Bearer " + props.item.apikey,
    Accept: "application/json",
  };

  const requests = [
    fetch("/api/groups/mealplans/today", { headers }).then((m) => {
      meal.value = m;
    }),
  ];
  if (!props.item.subtitle) {
    // Admin-only, so a non-admin key must not sink the whole card.
    requests.push(
      optional(fetch("/api/admin/about/statistics", { headers })).then((s) => {
        stats.value = s;
      }),
    );
  }
  return load(...requests);
}

start({ fetchData });
</script>
