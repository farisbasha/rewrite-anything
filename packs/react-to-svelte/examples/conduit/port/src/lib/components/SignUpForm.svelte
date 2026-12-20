<script>
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate } from '../link.js';
  import userSignUp from '../services/userSignUp';
  import FormFieldset from './FormFieldset.svelte';

  let { onError } = $props();
  const form = $state({ username: '', email: '', password: '' });
  const auth = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();

    userSignUp({ username: form.username, email: form.email, password: form.password })
      .then(auth.setAuthState)
      .then(() => navigate('/'))
      .catch(onError);
  };

  const inputHandler = (e) => {
    form[e.target.name] = e.target.value;
  };
</script>

<form onsubmit={handleSubmit}>
  <FormFieldset name="username" required placeholder="Your Name" value={form.username} handler={inputHandler}></FormFieldset>

  <FormFieldset name="email" type="email" required placeholder="Email" value={form.email} handler={inputHandler}></FormFieldset>

  <FormFieldset name="password" type="password" required placeholder="Password" value={form.password} handler={inputHandler}></FormFieldset>
  <button class="btn btn-lg btn-primary pull-xs-right">Sign up</button>
</form>
