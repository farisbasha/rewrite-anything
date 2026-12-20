<script>
  // One DOM text node. JSX keeps `{" "}`, `{text}` and literal text as separate text nodes; a Svelte template joins
  // neighbouring text and expressions into one. Chrome shapes text per node, so a joined node can move glyphs by a pixel
  // (tpl.10).
  let { value } = $props();
</script>

{value}
