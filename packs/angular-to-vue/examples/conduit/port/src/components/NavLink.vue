<script setup lang="ts">
// routerLink + routerLinkActive="active" (routing.15, routing.16, check.06). Angular adds the class and no aria-current, so this
// is a custom RouterLink around a plain <a>. Without `active` the link never gets the class (the signed-out Home link).
// Angular's matching: without exact, the link's path is a prefix of the address by whole segments ('/' matches everything);
// with exact, the path is the same and the query is the same (here: empty). Nothing is active before the router has navigated.
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { navigated } from '../router';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ to: string; active?: boolean; exact?: boolean }>();
const route = useRoute();
const trim = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
const isActive = computed(() => {
  if (!props.active || !navigated.value) return false;
  const here = trim(route.path);
  const link = trim(props.to);
  if (props.exact) return here === link && Object.keys(route.query).length === 0;
  return link === '/' || here === link || here.startsWith(`${link}/`);
});
</script>

<template>
  <RouterLink :to="to" custom v-slot="{ href, navigate }">
    <a v-bind="$attrs" :href="href" :class="{ active: isActive }" @click="navigate"><slot /></a>
  </RouterLink>
</template>
