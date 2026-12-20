<script>
  // <Link to={url || "#"}>: "#" keeps the current path (React Router resolves it against the location).
  import { page } from '$app/state';
  import { pathOf } from '../link.js';
  import Link from './Link.svelte';

  let { handler, icon, text, url, state } = $props();
  import Text from './Text.svelte';
</script>

<Link class="dropdown-item" onclick={handler} to={url || pathOf(page.url)} {state}>{#if icon}<i class={icon}></i>{/if}<Text value=" " /><Text value={text} /></Link>
