<script>
  // Profile.jsx: stays mounted across its two child routes (routing.05).
  import { page } from '$app/state';
  import AuthorInfo from '#lib/components/AuthorInfo.svelte';
  import ContainerRow from '#lib/components/ContainerRow.svelte';
  import NavItem from '#lib/components/NavItem.svelte';
  import { routeState } from '#lib/link.js';

  let { children } = $props();
  const base = $derived(`/profile/${page.params.username}`);
  const state = $derived(routeState(page));
</script>

<div class="profile-page">
  <div class="user-info">
    <ContainerRow>
      <AuthorInfo />
    </ContainerRow>
  </div>

  <ContainerRow>
    <div class="col-xs-12 col-md-10 offset-md-1">
      <div class="articles-toggle">
        <ul class="nav nav-pills outline-active">
          <NavItem text="My Articles" url={base} {state} />
          <NavItem text="Favorited Articles" url={`${base}/favorites`} {state} />
        </ul>
      </div>
      {@render children()}
    </div>
  </ContainerRow>
</div>
