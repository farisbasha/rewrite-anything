<script>
  import { page } from '$app/state';
  import { useAuth } from '../context/auth.svelte.js';
  import postComment from '../services/postComment';
  import Avatar from './Avatar.svelte';
  import Link from './Link.svelte';

  let { updateComments } = $props();
  let body = $state('');
  const auth = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (body.trim() === '') return;

    const request = postComment({ body, headers: $state.snapshot(auth.headers), slug: page.params.slug });
    // The original writes `.then(setForm({ body: "" }))`: the field is emptied at once, before the answer.
    body = '';
    request.then(updateComments).catch(console.error);
  };

  const handleChange = (e) => {
    body = e.target.value;
  };
</script>

{#if auth.isAuth}
  <form class="card comment-form" onsubmit={handleSubmit}>
    <div class="card-block">
      <textarea class="form-control" oninput={handleChange} placeholder="Write a comment..." rows="3" value={body}></textarea>
    </div>

    <div class="card-footer">
      <Avatar alt={auth.loggedUser?.username} className="comment-author-img" src={auth.loggedUser?.image} />
      <button class="btn btn-sm btn-primary">Post Comment</button>
    </div>
  </form>
{:else}
  <span><Link to="/login">Sign in</Link> or <Link to="/register">Sign up</Link> to add comments on this article.</span>
{/if}
