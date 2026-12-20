<script>
  import AuthPageContainer from '#lib/components/AuthPageContainer.svelte';
  import SignUpForm from '#lib/components/SignUpForm.svelte';

  let errorMessage = $state();

  const handleError = (error) => {
    errorMessage = error;
  };
</script>

<AuthPageContainer error={errorMessage} path="/login" text="Sign in to your account" title="Sign up">
  <SignUpForm onError={handleError} />
</AuthPageContainer>
