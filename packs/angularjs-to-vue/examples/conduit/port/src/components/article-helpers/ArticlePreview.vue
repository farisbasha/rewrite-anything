<script setup>
// components/article-helpers/article-preview.component.js + article-preview.html
import { useRoute } from 'vue-router';
import { stateHref } from '../../router/state.js';
import { hashKey } from '../../lib/hashKey.js';
import ArticleMeta from './ArticleMeta.vue';
import FavoriteBtn from '../buttons/FavoriteBtn.vue';

defineProps({ article: { type: Object, required: true } });
const route = useRoute();
const articleHref = (slug) => stateHref(route, 'app.article', { slug });
</script>

<template><article-preview><div class="article-preview">
  <ArticleMeta :article="article">
    <FavoriteBtn
      :article="article"
      class="pull-xs-right"><span class="ng-scope">
      {{article.favoritesCount}}
    </span></FavoriteBtn>
  </ArticleMeta>

  <a :href="articleHref(article.slug)" v-sref class="preview-link">
    <h1>{{ article.title }}</h1>
    <p>{{ article.description }}</p>
    <span>Read more...</span>
    <ul class="tag-list">
      <li class="tag-default tag-pill tag-outline"
        v-for="tag in article.tagList" :key="hashKey(tag)">
        {{tag}}
      </li>
    </ul>
  </a>
</div>
</article-preview></template>
