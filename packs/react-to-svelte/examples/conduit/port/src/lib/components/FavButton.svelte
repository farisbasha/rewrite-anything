<script>
  import { useAuth } from '../context/auth.svelte.js';
  import toggleFav from '../services/toggleFav';

  let { favorited, favoritesCount, handler, right, slug, text } = $props();
  let loading = $state(false);
  const auth = useAuth();

  const buttonPosition = $derived(right ? 'pull-xs-right' : '');
  const buttonStyle = $derived(favorited ? 'active' : '');
  const buttonText = $derived(text ? 'Favorite' : '');

  const handleClick = () => {
    if (!auth.isAuth) return alert('You need to login first');

    loading = true;

    toggleFav({ slug, favorited, headers: $state.snapshot(auth.headers) })
      .then(handler)
      .catch(console.error)
      .finally(() => {
        loading = false;
      });
  };
  import Text from './Text.svelte';
</script>

<button class={`btn btn-sm btn-outline-primary ${buttonPosition} ${buttonStyle}`} disabled={loading} onclick={handleClick}><i class="ion-heart"></i><Text value=" " /><Text value={buttonText} /><span class="counter"><Text value=" ( " /><Text value={favoritesCount} /><Text value=" )" /></span></button>
