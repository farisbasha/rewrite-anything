<script setup>
// components/article-helpers/article-meta.component.js + article-meta.html (transclude: true, rule comp.07)
import { useRoute } from 'vue-router';
import { stateHref } from '../../router/state.js';
import { longDate } from '../../lib/filters.js';

defineProps({ article: { type: Object, required: true } });
const route = useRoute();
const profileHref = (username) => stateHref(route, 'app.profile.main', { username });
</script>

<template><article-meta><div class="article-meta">
  <a :href="profileHref(article.author.username)" v-sref>
    <img :src="article.author.image || undefined" />
  </a>

  <div class="info">
    <a class="author"
      :href="profileHref(article.author.username)" v-sref>{{ article.author.username }}</a>
    <span class="date">{{ longDate(article.createdAt) }}</span>
  </div>

  <ng-transclude><slot /></ng-transclude>
</div>
</article-meta></template>
