<script>
  import { page } from '$app/state';
  import { useAuth } from '../context/auth.svelte.js';
  import ArticleAuthorButtons from './ArticleAuthorButtons.svelte';
  import FavButton from './FavButton.svelte';
  import FollowButton from './FollowButton.svelte';

  let { article, setArticle } = $props();
  const auth = useAuth();

  const followHandler = (author) => {
    setArticle((prev) => ({ ...prev, author }));
  };

  const handleFav = ({ favorited, favoritesCount }) => {
    setArticle((prev) => ({ ...prev, favorited, favoritesCount }));
  };
</script>

{#if auth.loggedUser.username === article?.author?.username}
  <ArticleAuthorButtons {...article} slug={page.params.slug} />
{:else}
  <FollowButton {...article?.author} handler={followHandler} />
  <FavButton {...article} handler={handleFav} text />
{/if}
