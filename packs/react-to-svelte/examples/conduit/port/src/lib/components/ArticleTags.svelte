<script>
  let { tagList } = $props();
</script>

{#if tagList?.length > 0}
  <ul class="tag-list">
    {#each tagList as tag (tag)}<li class="tag-default tag-pill tag-outline">{tag}</li>{/each}
  </ul>
{/if}
