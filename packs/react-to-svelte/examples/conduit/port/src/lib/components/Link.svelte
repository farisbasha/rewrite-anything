<script>
  // react-router-dom <Link to state>: a hash href, and a click that keeps the route state (routing.06).
  import { page } from '$app/state';
  import { href, navigate, pathOf } from '../link.js';

  let { to, state, class: className, onclick, children, ...rest } = $props();

  function click(e) {
    onclick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    // React Router replaces the entry when the address does not change.
    navigate(to, { state, replace: pathOf(page.url) === to });
  }
</script>

<a {...rest} class={className} href={href(to)} onclick={click}>{@render children?.()}</a>
