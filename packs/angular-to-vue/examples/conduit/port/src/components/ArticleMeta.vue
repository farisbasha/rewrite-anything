<script setup lang="ts">
// features/article/components/article-meta.component: avatar, author, date, then the projected content (<ng-content>, comp.06).
import type { Article } from '../api/types';
import { defaultImage, longDate } from '../lib/pipes';
import NavLink from './NavLink.vue';

defineProps<{ article: Article }>();
const profile = (name: string) => `/profile/${encodeURIComponent(name)}`;
</script>

<template>
  <app-article-meta>
    <div class="article-meta">
      <NavLink :to="profile(article.author.username)">
        <img :src="defaultImage(article.author.image)" />
      </NavLink>

      <div class="info">
        <NavLink class="author" :to="profile(article.author.username)">{{ ` ${article.author.username} ` }}</NavLink>
        <span class="date">{{ ` ${longDate(article.createdAt)} ` }}</span>
      </div>

      <slot />
    </div>
  </app-article-meta>
</template>
