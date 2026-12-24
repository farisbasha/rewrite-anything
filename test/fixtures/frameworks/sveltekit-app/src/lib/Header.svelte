<script lang="ts">
  import { PUBLIC_SITE_NAME } from '$env/static/public';
  let count = $state(0);
  async function refresh() {
    const res = await fetch('/api/items');
    count = (await res.json()).length;
  }
</script>

<!-- fetch('/api/never-called') is only a comment -->
<header>{PUBLIC_SITE_NAME} ({count}) <button onclick={refresh}>refresh</button></header>
