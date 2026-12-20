<script>
  import Link from './Link.svelte';
  import SourceCodeLink from './SourceCodeLink.svelte';
  import Text from './Text.svelte';
</script>

<div class="container">
  <Link to="/" class="logo-font">conduit</Link>
  <span class="attribution">An interactive learning project from<Text value=" " /><a href="https://thinkster.io">Thinkster</a>. Code &amp; design licensed under MIT.</span>

  <SourceCodeLink right />
</div>
