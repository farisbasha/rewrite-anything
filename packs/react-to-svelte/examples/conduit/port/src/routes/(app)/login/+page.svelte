<script>
  import AuthPageContainer from '#lib/components/AuthPageContainer.svelte';
  import LoginForm from '#lib/components/LoginForm.svelte';

  let errorMessage = $state();

  const handleError = (error) => {
    errorMessage = error;
  };
</script>

<AuthPageContainer error={errorMessage} path="/register" text="Need an account?" title="Sign in">
  <LoginForm onError={handleError} />
</AuthPageContainer>
