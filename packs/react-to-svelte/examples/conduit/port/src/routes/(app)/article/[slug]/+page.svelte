<script>
  // Article.jsx with its index route CommentsSection.jsx.
  import { page } from '$app/state';
  import { compiler } from 'markdown-to-jsx/html';
  import { untrack } from 'svelte';
  import ArticleMeta from '#lib/components/ArticleMeta.svelte';
  import ArticlesButtons from '#lib/components/ArticlesButtons.svelte';
  import ArticleTags from '#lib/components/ArticleTags.svelte';
  import BannerContainer from '#lib/components/BannerContainer.svelte';
  import CommentEditor from '#lib/components/CommentEditor.svelte';
  import CommentList from '#lib/components/CommentList.svelte';
  import { useAuth } from '#lib/context/auth.svelte.js';
  import { navigate, routeState } from '#lib/link.js';
  import getArticle from '#lib/services/getArticle';

  // useState(state || {}): the preview's article from the route state, read once (routing.07, state.09).
  let article = $state(untrack(() => ({ ...(routeState(page) || {}) })));
  const auth = useAuth();

  function setArticle(next) {
    article = typeof next === 'function' ? next($state.snapshot(article)) : next;
  }

  // useEffect(..., [isAuth, slug, headers, state, navigate]) (state.04).
  $effect(() => {
    const state = routeState(page);
    const slug = page.params.slug;
    const headers = auth.headers;
    auth.isAuth;
    if (state) return;

    getArticle({ slug, headers: $state.snapshot(headers) })
      .then(setArticle)
      .catch((error) => {
        console.error(error);
        navigate('/not-found', { replace: true });
      });
  });

  let comment = $state({});

  const handleUpdates = (e) => {
    comment = e;
  };
</script>

<div class="article-page">
  <BannerContainer>
    <h1>{article?.title}</h1>
    <ArticleMeta author={article?.author} createdAt={article?.createdAt}>
      <ArticlesButtons {article} {setArticle} />
    </ArticleMeta>
  </BannerContainer>

  <div class="container page">
    <div class="row article-content">
      <div class="col-md-12">
        {#if article?.body}
          {@html compiler(article.body, { forceBlock: true })}
        {/if}
        <ArticleTags tagList={article?.tagList} />
      </div>
    </div>

    <hr />

    <div class="article-actions">
      <ArticleMeta author={article?.author} createdAt={article?.createdAt}>
        <ArticlesButtons {article} {setArticle} />
      </ArticleMeta>
    </div>

    <div class="row">
      <div class="col-xs-12 col-md-8 offset-md-2">
        <CommentEditor updateComments={handleUpdates} />
        <CommentList triggerUpdate={comment} updateComments={handleUpdates} />
      </div>
    </div>
  </div>
</div>
