<script>
  import ArticleMeta from './ArticleMeta.svelte';
  import ArticleTags from './ArticleTags.svelte';
  import FavButton from './FavButton.svelte';
  import Link from './Link.svelte';

  let { articles, loading, updateArticles } = $props();

  const handleFav = (article) => {
    const items = [...articles];

    const updatedArticles = items.map((item) => (item.slug === article.slug ? { ...item, ...article } : item));

    updateArticles((prev) => ({ ...prev, articles: updatedArticles }));
  };
</script>

{#if articles?.length > 0}
  {#each articles as article (article.slug)}
    <div class="article-preview">
      <ArticleMeta author={article.author} createdAt={article.createdAt}>
        <FavButton favorited={article.favorited} favoritesCount={article.favoritesCount} handler={handleFav} right slug={article.slug} />
      </ArticleMeta>
      <Link to={`/article/${article.slug}`} state={article} class="preview-link"><h1>{article.title}</h1><p>{article.description}</p><span>Read more...</span><ArticleTags tagList={article.tagList} /></Link>
    </div>
  {/each}
{:else if loading}
  <div class="article-preview">Loading article...</div>
{:else}
  <div class="article-preview">No articles available.</div>
{/if}
