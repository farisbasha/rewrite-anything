<script>
  let { left, right } = $props();

  const position = $derived(left ? 'left' : right ? 'right' : '');
</script>

<ul class={`nav navbar-nav pull-xs-${position}`}>
  <li class="nav-item">
    <a class="nav-link" href="https://github.com/TonyMckes/conduit-realworld-example-app"><i class="ion-social-github"></i> Source code</a>
  </li>
</ul>
