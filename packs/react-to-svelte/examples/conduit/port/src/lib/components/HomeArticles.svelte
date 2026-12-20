<script>
  import { useArticles } from '../articles.svelte.js';
  import { useFeedContext } from '../context/feed.svelte.js';
  import ArticlesPagination from './ArticlesPagination.svelte';
  import ArticlesPreview from './ArticlesPreview.svelte';

  const feed = useFeedContext();
  const list = useArticles(() => ({ location: feed.tabName, tabName: feed.tabName, tagName: feed.tagName }));
</script>

{#if list.loading}
  <div class="article-preview">
    <em>Loading articles list...</em>
  </div>
{:else if list.articles.length > 0}
  <ArticlesPreview articles={list.articles} loading={list.loading} updateArticles={list.setArticlesData} />

  <ArticlesPagination articlesCount={list.articlesCount} location={feed.tabName} tagName={feed.tagName} updateArticles={list.setArticlesData} />
{:else}
  <div class="article-preview">Articles not available.</div>
{/if}
