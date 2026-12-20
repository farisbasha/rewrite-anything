<script>
  import { useFeedContext } from '../context/feed.svelte.js';

  let { icon, name, text } = $props();
  const feed = useFeedContext();

  const handleClick = (e) => {
    feed.changeTab(e, name);
  };
  import Text from './Text.svelte';
</script>

<li class="nav-item">
  <button class={`nav-link ${feed.tabName === name ? 'active' : ''}`} onclick={handleClick}>{#if icon}<i class="ion-pound"></i>{/if}<Text value=" " /><Text value={text} /></button>
</li>
