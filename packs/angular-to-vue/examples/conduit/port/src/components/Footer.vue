<script setup lang="ts">
// core/layout/footer.component: `today | date: 'yyyy'` (pipe.02).
import { year } from '../lib/pipes';
import NavLink from './NavLink.vue';

const today = Date.now();
</script>

<template>
  <app-layout-footer>
    <footer>
      <div class="container">
        <NavLink class="logo-font" to="/"><img src="assets/conduit-logo.svg" alt="Conduit" class="footer-logo" /></NavLink>
        <span class="attribution">
          &copy; {{ year(today) }}. An interactive learning project from
          <a href="https://github.com/gothinkster/realworld">RealWorld OSS Project</a>. Code licensed under MIT.
        </span>
      </div>
    </footer>
  </app-layout-footer>
</template>
