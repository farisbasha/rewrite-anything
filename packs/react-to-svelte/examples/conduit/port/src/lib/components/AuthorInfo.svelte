<script>
  import { page } from '$app/state';
  import { compiler } from 'markdown-to-jsx/html';
  import { untrack } from 'svelte';
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate, routeState } from '../link.js';
  import getProfile from '../services/getProfile';
  import Avatar from './Avatar.svelte';
  import FollowButton from './FollowButton.svelte';
  import Link from './Link.svelte';

  // useState(state || {}): the route state is read once, when the component is created (state.09, routing.07).
  let author = $state(untrack(() => ({ ...(routeState(page) || {}) })));
  const auth = useAuth();
  const username = $derived(page.params.username);

  $effect(() => {
    const state = routeState(page);
    const headers = auth.headers;
    const name = username;
    if (state && state.bio === untrack(() => author.bio)) return;

    getProfile({ headers: $state.snapshot(headers), username: name })
      .then((profile) => {
        author = profile;
      })
      .catch((error) => {
        console.error(error);
        navigate('/not-found', { replace: true });
      });
  });

  const followHandler = ({ followersCount, following }) => {
    author = { ...author, followersCount, following };
  };
</script>

<div class="col-xs-12 col-md-10 offset-md-1">
  <Avatar alt={username} className="user-img" src={author.image} />
  <h4>{username}</h4>

  {#if author.bio}
    {@html compiler(author.bio, { forceBlock: true })}
  {/if}

  {#if username === auth.loggedUser.username}
    <Link class="btn btn-sm btn-outline-secondary action-btn" to="/settings"><i class="ion-gear-a"></i> Edit Profile Settings</Link>
  {:else}
    <FollowButton followersCount={author.followersCount} following={author.following} handler={followHandler} {username} />
  {/if}
</div>
