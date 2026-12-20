<script>
  import { useAuth } from '../context/auth.svelte.js';
  import DropdownMenu from './DropdownMenu.svelte';
  import Link from './Link.svelte';
  import NavItem from './NavItem.svelte';
  import SourceCodeLink from './SourceCodeLink.svelte';

  const auth = useAuth();
</script>

<nav class="navbar navbar-light">
  <div class="container">
    <Link class="navbar-brand" to="/">conduit</Link>

    <SourceCodeLink left />

    <ul class="nav navbar-nav pull-xs-right">
      <NavItem text="Home" icon="ion-compose" url="/" />

      {#if auth.isAuth}
        <NavItem text="New Article" icon="ion-compose" url="/editor" />
        <DropdownMenu />
      {/if}

      {#if !auth.isAuth}
        <NavItem text="Login" icon="ion-log-in" url="/login" />
        <NavItem text="Sign up" url="/register" />
      {/if}
    </ul>
  </div>
</nav>
