<script>
  let { children, type } = $props();
</script>

<div class={`container ${type || ''}`}>
  <div class="row">
    {@render children?.()}
  </div>
</div>
