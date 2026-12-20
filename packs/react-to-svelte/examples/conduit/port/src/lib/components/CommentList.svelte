<script>
  import { page } from '$app/state';
  import { useAuth } from '../context/auth.svelte.js';
  import dateFormatter from '../helpers/dateFormatter';
  import deleteComment from '../services/deleteComment';
  import getComments from '../services/getComments';
  import CommentAuthor from './CommentAuthor.svelte';

  let { triggerUpdate, updateComments } = $props();
  let comments = $state([]);
  const auth = useAuth();

  // useEffect(..., [slug, triggerUpdate]) (state.04).
  $effect(() => {
    const slug = page.params.slug;
    triggerUpdate;

    getComments({ slug })
      .then((list) => {
        comments = list;
      })
      .catch(console.error);
  });

  const handleClick = (commentId) => {
    if (!auth.isAuth) alert('You need to login first');

    const confirmation = window.confirm('Want to delete the comment?');
    if (!confirmation) return;

    deleteComment({ commentId, headers: $state.snapshot(auth.headers), slug: page.params.slug })
      .then(updateComments)
      .catch(console.error);
  };
</script>

{#if comments?.length > 0}
  {#each comments as { author, body, createdAt, id } (id)}
    <div class="card">
      <div class="card-block">
        <p class="card-text">{body}</p>
      </div>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <div class="card-footer"><CommentAuthor {...author} /><span class="date-posted">{dateFormatter(createdAt)}</span>{#if auth.isAuth && auth.loggedUser.username === author.username}<button class="btn btn-sm btn-outline-secondary pull-xs-right" onclick={() => handleClick(id)}><i class="ion-trash-a"></i></button>{/if}</div>
    </div>
  {/each}
{:else}
  <div>There are no comments yet...</div>
{/if}
