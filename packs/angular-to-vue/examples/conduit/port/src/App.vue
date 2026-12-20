<script setup lang="ts">
// app.component.html: header, outlet, footer. Angular reuses a routed component only while the route config stays the same
// (its default RouteReuseStrategy); Vue reuses it whenever the component is the same. Keying the page by its route record
// gives Angular's rule: /login to /register, or / to /tag/x, makes a new page; a new query keeps it (routing.04).
import { RouterView } from 'vue-router';
import Footer from './components/Footer.vue';
import Header from './components/Header.vue';
</script>

<template>
  <Header />

  <router-outlet></router-outlet>
  <RouterView v-slot="{ Component, route }">
    <component :is="Component" :key="route.matched[0]?.path" />
  </RouterView>

  <Footer />
</template>
