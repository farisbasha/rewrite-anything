<script setup>
// layout/footer.component.js + footer.html
import { useRoute } from 'vue-router';
import { AppConstants } from '../config.js';
import { stateHref } from '../router/state.js';
import { lowercase, yyyy } from '../lib/filters.js';

const route = useRoute();
const appName = AppConstants.appName;
const date = new Date();
const homeHref = stateHref(route, 'app.home');
</script>

<template><app-footer><footer>
  <div class="container">
    <a class="logo-font" :href="homeHref" v-sref>{{ lowercase(appName) }}</a>
    <span class="attribution">
      &copy; {{ yyyy(date) }}.
      An interactive learning project from <a href="https://thinkster.io">Thinkster</a>.
      Code licensed under MIT.
    </span>
  </div>
</footer>
</app-footer></template>
