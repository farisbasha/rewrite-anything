<script>
  // ProfileArticles.jsx and ProfileFavArticles.jsx differ only in the list and the two texts.
  import { page } from '$app/state';
  import { useArticles } from '../articles.svelte.js';
  import ArticlesPagination from './ArticlesPagination.svelte';
  import ArticlesPreview from './ArticlesPreview.svelte';
  import Text from './Text.svelte';

  let { location, loadingText, emptyText } = $props();
  const username = $derived(page.params.username);
  const list = useArticles(() => ({ location, username }));
</script>

{#if list.loading}
  <div class="article-preview">
    <em>Loading <Text value={username} /><Text value={` ${loadingText}`} /></em>
  </div>
{:else if list.articles.length > 0}
  <ArticlesPreview articles={list.articles} loading={list.loading} updateArticles={list.setArticlesData} />

  <ArticlesPagination articlesCount={list.articlesCount} {location} updateArticles={list.setArticlesData} {username} />
{:else}
  <div class="article-preview"><Text value={username} /><Text value={` ${emptyText}`} /></div>
{/if}
