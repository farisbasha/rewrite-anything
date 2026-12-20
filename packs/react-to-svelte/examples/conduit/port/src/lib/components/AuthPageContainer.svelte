<script>
  import ContainerRow from './ContainerRow.svelte';
  import Link from './Link.svelte';

  let { children, error, path, text, title } = $props();
</script>

<div class="auth-page">
  <ContainerRow type="page">
    <div class="col-md-6 offset-md-3 col-xs-12">
      <h1 class="text-xs-center">{title}</h1>
      <p class="text-xs-center">
        <Link to={path}>{text}</Link>
      </p>

      {#if error}
        <ul class="error-messages">
          <li>{error}</li>
        </ul>
      {/if}

      {@render children?.()}
    </div>
  </ContainerRow>
</div>
