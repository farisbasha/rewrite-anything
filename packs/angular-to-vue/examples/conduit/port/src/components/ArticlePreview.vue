<script setup lang="ts">
// features/article/components/article-preview.component. The input is copied into local state that a favourite updates (comp.04).
import { ref, watch } from 'vue';
import type { Article } from '../api/types';
import ArticleMeta from './ArticleMeta.vue';
import FavoriteButton from './FavoriteButton.vue';
import NavLink from './NavLink.vue';

const props = defineProps<{ articleInput: Article }>();
const article = ref<Article>(props.articleInput);
watch(
  () => props.articleInput,
  (v) => {
    article.value = v;
  },
);

function toggleFavorite(favorited: boolean) {
  const a = article.value;
  article.value = { ...a, favorited, favoritesCount: favorited ? a.favoritesCount + 1 : a.favoritesCount - 1 };
}
</script>

<template>
  <app-article-preview>
    <div class="article-preview">
      <ArticleMeta :article="article">
        <FavoriteButton :article="article" class="pull-xs-right" @toggle="toggleFavorite">{{ ` ${article.favoritesCount} ` }}</FavoriteButton>
      </ArticleMeta>

      <NavLink :to="`/article/${article.slug}`" class="preview-link">
        <h1>{{ article.title }}</h1>
        <p>{{ article.description }}</p>
        <span>Read more...</span>
        <ul class="tag-list">
          <li v-for="tag in article.tagList" :key="tag" class="tag-default tag-pill tag-outline">{{ ` ${tag} ` }}</li>
        </ul>
      </NavLink>
    </div>
  </app-article-preview>
</template>
