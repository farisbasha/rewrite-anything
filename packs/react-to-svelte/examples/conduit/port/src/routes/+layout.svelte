<script>
  // main.jsx: the axios address, the two style sheets in the same order, and AuthProvider around every route (context.03).
  import '#lib/api.js';
  import '#lib/styles.css';
  import '#lib/index.css';
  import { provideAuth } from '#lib/context/auth.svelte.js';

  let { children } = $props();

  provideAuth();
</script>

{@render children()}
