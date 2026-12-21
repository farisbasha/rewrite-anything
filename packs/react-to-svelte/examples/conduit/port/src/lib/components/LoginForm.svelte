<script>
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate } from '../link.js';
  import userLogin from '../services/userLogin';
  import FormFieldset from './FormFieldset.svelte';

  let { onError } = $props();
  const form = $state({ email: '', password: '' });
  const auth = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();

    userLogin({ email: form.email, password: form.password })
      .then(auth.setAuthState)
      .then(() => navigate('/'))
      .catch(onError);
  };

</script>

<form onsubmit={handleSubmit}>
  <FormFieldset type="email" name="email" required placeholder="Email" bind:value={form.email} autoFocus></FormFieldset>

  <FormFieldset name="password" type="password" required placeholder="Password" bind:value={form.password} minLength="5"></FormFieldset>
  <button class="btn btn-lg btn-primary pull-xs-right">Login</button>
</form>
