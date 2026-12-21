<script>
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate } from '../link.js';
  import userUpdate from '../services/userUpdate';
  import FormFieldset from './FormFieldset.svelte';

  const auth = useAuth();
  // useState(initial): read once when the form is created, not kept in step with the context (state.09).
  const form = $state({
    bio: auth.loggedUser.bio || '',
    email: auth.loggedUser.email,
    image: auth.loggedUser.image || '',
    password: auth.loggedUser.password || '',
    username: auth.loggedUser.username,
  });

  let inactive = $state(false);

  $effect(() => {
    auth.loggedUser;
    if (!auth.isAuth) navigate('/');
  });

  // the field itself is bound; a change also brings the submit button back
  const inputHandler = () => {
    inactive = false;
  };

  const formSubmit = async (e) => {
    e.preventDefault();

    if (inactive) return;

    userUpdate({ headers: $state.snapshot(auth.headers), ...$state.snapshot(form) })
      .then(auth.setAuthState)
      .catch(console.error);
    inactive = true;
  };
</script>

{#if auth.isAuth}
  <form onsubmit={formSubmit}>
    <fieldset>
      <FormFieldset placeholder="URL of profile picture" name="image" bind:value={form.image} handler={inputHandler}></FormFieldset>

      <FormFieldset placeholder="Your Name" name="username" required bind:value={form.username} handler={inputHandler}></FormFieldset>

      <fieldset class="form-group">
        <textarea class="form-control form-control-lg" rows="8" placeholder="Short bio about you" name="bio" bind:value={form.bio} oninput={inputHandler}></textarea>
      </fieldset>

      <FormFieldset placeholder="Email" name="email" required bind:value={form.email} handler={inputHandler}></FormFieldset>

      <FormFieldset type="password" name="password" bind:value={form.password} placeholder="Password" handler={inputHandler}></FormFieldset>

      {#if !inactive}
        <button type="submit" class="btn btn-lg btn-primary pull-xs-right">Update Settings</button>
      {/if}
    </fieldset>
  </form>
{/if}
