<script setup>
// components/article-helpers/article-list.component.js + article-list.html.
// The original's list listens to $broadcast('setListTo') from the home page and writes the new configuration back
// through its '=' binding; here the owner assigns a new configuration and the list watches the prop (rule comp.12).
// $emit('setPageTo') from the pagination is its `setPageTo` event (rule comp.11). The configuration object is the
// owner's: the list writes currentPage, totalPages and the limit/offset filters into it, as the original does.
import { reactive, watch } from 'vue';
import { Articles } from '../../services/articles.js';
import { hashKey } from '../../lib/hashKey.js';
import ArticlePreview from './ArticlePreview.vue';
import ListPagination from './ListPagination.vue';

const props = defineProps({
  limit: { type: Number, default: undefined },
  listConfig: { type: Object, default: undefined },
});
const ctrl = reactive({ list: [], loading: undefined, listConfig: undefined });

function setListTo(newList) {
  // Set the current list to an empty array
  ctrl.list = [];
  // Set listConfig to the new list's config
  ctrl.listConfig = newList;
  runQuery();
}

function setPageTo(pageNumber) {
  ctrl.listConfig.currentPage = pageNumber;
  runQuery();
}

function runQuery() {
  // Show the loading indicator
  ctrl.loading = true;
  ctrl.listConfig = ctrl.listConfig || {};

  // Create an object for this query
  const queryConfig = {
    type: ctrl.listConfig.type || undefined,
    filters: ctrl.listConfig.filters || {},
  };

  // Set the limit filter from the component's attribute
  queryConfig.filters.limit = props.limit;

  // If there is no page set, set page as 1
  if (!ctrl.listConfig.currentPage) {
    ctrl.listConfig.currentPage = 1;
  }

  // Add the offset filter
  queryConfig.filters.offset = props.limit * (ctrl.listConfig.currentPage - 1);

  // Run the query
  Articles.query(queryConfig).then((res) => {
    ctrl.loading = false;

    // Update list and total pages
    ctrl.list = res.articles;

    ctrl.listConfig.totalPages = Math.ceil(res.articlesCount / props.limit);
  });
}

watch(() => props.listConfig, setListTo, { immediate: true });
</script>

<template><article-list><ArticlePreview
  :article="article"
  v-for="article in ctrl.list" :key="hashKey(article)" />

<div class="article-preview"
  :class="{ 'ng-hide': !ctrl.loading }">
  Loading articles...
</div>

<div class="article-preview"
  :class="{ 'ng-hide': !(!ctrl.loading && !(ctrl.list && ctrl.list.length)) }">
  No articles are here... yet.
</div>

<ListPagination
 :total-pages="ctrl.listConfig && ctrl.listConfig.totalPages"
 :current-page="ctrl.listConfig && ctrl.listConfig.currentPage"
 :class="{ 'ng-hide': (ctrl.listConfig && ctrl.listConfig.totalPages) <= 1 }"
 @set-page-to="setPageTo" />
</article-list></template>
