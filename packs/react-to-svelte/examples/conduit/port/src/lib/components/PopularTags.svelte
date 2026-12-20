<script>
  import { onMount } from 'svelte';
  import { useFeedContext } from '../context/feed.svelte.js';
  import getTags from '../services/getTags';

  let tags = $state([]);
  let loading = $state(false);
  const feed = useFeedContext();

  // useEffect(..., []): once, on mount (state.05).
  onMount(() => {
    loading = true;

    getTags()
      .then((list) => {
        tags = list;
      })
      .catch(console.error)
      .finally(() => {
        loading = false;
      });
  });

  const handleClick = (e) => {
    feed.changeTab(e, 'tag');
  };
</script>

<aside class="col-md-3">
  <div class="sidebar">
    <h6>Popular Tags</h6>
    <div class="tag-list">
      {#if tags.length > 0}
        {#each tags.slice(0, 50) as name (name)}<button class="tag-pill tag-default" onclick={handleClick}>{name}</button>{/each}
      {:else if loading}
        <p>Loading tags...</p>
      {:else}
        <p>Tags list not available</p>
      {/if}
    </div>
  </div>
</aside>
