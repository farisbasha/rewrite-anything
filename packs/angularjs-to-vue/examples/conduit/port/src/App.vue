<script setup>
// The abstract `app` state's view (layout/app-view.html), drawn inside index.html's <div ui-view> once the first transition
// has succeeded, as ui-view fills itself on $stateChangeSuccess (rules routing.02, check.04). The inner <div ui-view>
// holds the child state's view; its key changes when ui-router would create the view again (router/index.js).
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import AppHeader from './layout/AppHeader.vue';
import AppFooter from './layout/AppFooter.vue';

const route = useRoute();
const views = computed(() => route.meta.$views || []);
</script>

<template><template v-if="views.length"><AppHeader :key="'header' + views[0]" />

<!-- uiView: --><div ui-view><RouterView v-slot="{ Component, route: r }"><component :is="Component" :key="r.meta.$views[1]" /></RouterView></div>

<AppFooter :key="'footer' + views[0]" />
</template></template>
