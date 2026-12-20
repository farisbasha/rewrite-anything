<script>
  let { children } = $props();
</script>

<div class="banner">
  <div class="container">
    {@render children?.()}
  </div>
</div>
