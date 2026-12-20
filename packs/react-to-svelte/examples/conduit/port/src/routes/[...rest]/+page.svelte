<script>
  // <Route path="*" element={<NotFound />}> outside the layout route: no header or footer (routing.03).
  import Link from '#lib/components/Link.svelte';
</script>

<div class="not-found">
  <h1>404 Not Found</h1>
  <Link to="/">Go to home page</Link>
</div>
