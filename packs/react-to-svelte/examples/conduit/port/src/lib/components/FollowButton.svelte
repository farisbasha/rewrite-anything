<script>
  import { useAuth } from '../context/auth.svelte.js';
  import toggleFollow from '../services/toggleFollow';

  let { followersCount, following, handler, username } = $props();
  let loading = $state(false);
  const auth = useAuth();

  const buttonStyle = $derived(following ? 'btn-secondary' : '');
  const iconStyle = $derived(following ? 'ion-minus-round' : 'ion-plus-round');
  const text = $derived(!auth.isAuth ? 'Followers' : following ? ' Unfollow ' : ' Follow ');

  const handleClick = () => {
    if (!auth.isAuth) return alert('You need to login first');

    loading = true;

    toggleFollow({ following, headers: $state.snapshot(auth.headers), username })
      .then(handler)
      .catch(console.error)
      .finally(() => {
        loading = false;
      });
  };
  import Text from './Text.svelte';
</script>

<button class={`btn btn-sm action-btn ${buttonStyle}`} disabled={loading} onclick={handleClick} style:color="#777">{#if auth.isAuth}<i class={iconStyle}></i>{/if}<Text value=" " /><Text value={text} /><Text value=" " />{#if auth.isAuth}<Text value={username} />{/if}<span class="counter"><Text value=" ( " /><Text value={followersCount} /><Text value=" )" /></span></button>{' '}
