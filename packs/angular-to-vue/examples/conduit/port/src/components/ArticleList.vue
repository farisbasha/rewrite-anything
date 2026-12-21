<script setup lang="ts">
// features/article/components/article-list.component. ngOnChanges over config and currentPage becomes an immediate watcher
// (comp.16); the page signals become refs; pageChange is an emitted event (comp.05).
import { ref, watch } from 'vue';
import { articles } from '../api/services';
import type { Article, ArticleListConfig } from '../api/types';
import ArticlePreview from './ArticlePreview.vue';
import NavLink from './NavLink.vue';

const props = withDefaults(
  defineProps<{ limit: number; config: ArticleListConfig; currentPage?: number; isFollowingFeed?: boolean }>(),
  { currentPage: 1, isFollowingFeed: false },
);
const emit = defineEmits<{ pageChange: [number] }>();

type Loading = 'NOT_LOADED' | 'LOADING' | 'LOADED';
let query: ArticleListConfig | undefined;
const results = ref<Article[]>([]);
const page = ref(1);
const totalPages = ref<number[]>([]);
const loading = ref<Loading>('NOT_LOADED');

watch(
  () => [props.config, props.currentPage] as const,
  ([config, currentPage], old) => {
    const configChanged = !old || old[0] !== config;
    const pageChanged = !old || old[1] !== currentPage;
    if (configChanged && config) {
      query = config;
      if (!(pageChanged && currentPage)) page.value = 1;
    }
    if (pageChanged && currentPage) page.value = currentPage;
    if (query && (configChanged || pageChanged)) void runQuery();
  },
  { immediate: true },
);

function setPageTo(pageNumber: number) {
  if (pageNumber !== page.value) {
    page.value = pageNumber;
    emit('pageChange', pageNumber);
    void runQuery();
  }
}

async function runQuery() {
  if (!query) return;
  loading.value = 'LOADING';
  results.value = [];
  // limit and offset are written into the shared filters object, as the original does
  if (props.limit) {
    query.filters.limit = props.limit;
    query.filters.offset = props.limit * (page.value - 1);
  }
  const data = await articles.query(query);
  loading.value = 'LOADED';
  results.value = data.articles;
  totalPages.value = Array.from(new Array(Math.ceil(data.articlesCount / props.limit)), (_v, index) => index + 1);
}
</script>

<template>
  <app-article-list>
    <div v-if="loading === 'LOADING'" class="article-preview">Loading articles...</div>

    <template v-if="loading === 'LOADED'">
      <ArticlePreview v-for="article in results" :key="article.slug" :article-input="article" />
      <div v-if="!results.length" class="article-preview empty-feed-message">
        <template v-if="isFollowingFeed">
          Your feed is empty. Follow some users to see their articles here, or check out the
          <NavLink to="/">Global Feed</NavLink>!
        </template>
        <template v-else> No articles are here... yet. </template>
      </div>

      <nav>
        <ul class="pagination">
          <li v-for="pageNumber in totalPages" :key="pageNumber" class="page-item" :class="{ active: pageNumber === page }">
            <button class="page-link" @click="setPageTo(pageNumber)">{{ ` ${pageNumber} ` }}</button>
          </li>
        </ul>
      </nav>
    </template>
  </app-article-list>
</template>

<style scoped>
.page-link {
  cursor: pointer;
}
</style>
