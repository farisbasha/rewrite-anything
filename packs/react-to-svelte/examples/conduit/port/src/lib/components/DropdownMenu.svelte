<script>
  import { useAuth } from '../context/auth.svelte.js';
  import userLogout from '../services/userLogout';
  import Avatar from './Avatar.svelte';
  import DropdownItem from './DropdownItem.svelte';

  let dropdown = $state(false);
  const auth = useAuth();
  const username = $derived(auth.loggedUser?.username);
  const image = $derived(auth.loggedUser?.image);

  const logout = () => {
    auth.setAuthState(userLogout);
  };

  const handleClick = () => {
    dropdown = !dropdown;
  };
</script>

<li class="nav-item dropdown">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="nav-link dropdown-toggle cursor-pointer" onclick={handleClick}><Avatar alt={username} className="user-pic" src={image} />{username}</div>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="dropdown-menu" style:display={dropdown ? 'block' : 'none'} onmouseleave={handleClick}>
    <!-- JSX puts no space between these inline links; a line break in a Svelte template is one (tpl.05). -->
    <DropdownItem icon="ion-person" text="Profile" url={`/profile/${username}`} state={auth.loggedUser} /><DropdownItem icon="ion-gear-a" text="Settings" url="/settings" /><div class="dropdown-divider"></div><DropdownItem icon="ion-log-out" text="Logout" handler={logout} />
  </div>
</li>
