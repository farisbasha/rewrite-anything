<script>
  // <NavLink end className={({ isActive }) => ...}>: active only on the exact path, with aria-current (routing.05).
  import { page } from '$app/state';
  import { pathOf } from '../link.js';
  import Link from './Link.svelte';

  let { icon, text, url, state } = $props();

  const isActive = $derived(pathOf(page.url).replace(/(.)\/$/, '$1').toLowerCase() === url.toLowerCase());
  import Text from './Text.svelte';
</script>

<li class="nav-item">
  <Link class={`nav-link ${isActive ? 'active' : ''}`} aria-current={isActive ? 'page' : undefined} {state} to={url}>{#if icon}<i class={icon}></i>{/if}<Text value=" " /><Text value={text} /></Link>
</li>
