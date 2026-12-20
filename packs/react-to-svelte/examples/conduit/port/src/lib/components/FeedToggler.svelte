<script>
  import { useAuth } from '../context/auth.svelte.js';
  import { useFeedContext } from '../context/feed.svelte.js';
  import FeedNavLink from './FeedNavLink.svelte';

  const auth = useAuth();
  const feed = useFeedContext();
</script>

<div class="feed-toggle">
  <ul class="nav nav-pills outline-active">
    {#if auth.isAuth}
      <FeedNavLink name="feed" text="Your Feed" />
    {/if}

    <FeedNavLink name="global" text="Global Feed" />

    {#if feed.tabName === 'tag'}
      <FeedNavLink icon name="tag" text={feed.tagName} />
    {/if}
  </ul>
</div>
