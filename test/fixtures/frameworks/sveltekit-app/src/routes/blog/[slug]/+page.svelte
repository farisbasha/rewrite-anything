<script lang="ts">
  let { data, form } = $props();
</script>

<article>{data.post.title}</article>
<form method="POST"><button>Like</button></form>
