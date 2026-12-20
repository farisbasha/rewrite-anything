<script>
  // Home.jsx with its index route HomeArticles.jsx; FeedProvider lives here (context.04).
  import BannerContainer from '#lib/components/BannerContainer.svelte';
  import ContainerRow from '#lib/components/ContainerRow.svelte';
  import FeedToggler from '#lib/components/FeedToggler.svelte';
  import HomeArticles from '#lib/components/HomeArticles.svelte';
  import PopularTags from '#lib/components/PopularTags.svelte';
  import { useAuth } from '#lib/context/auth.svelte.js';
  import { provideFeed } from '#lib/context/feed.svelte.js';

  const auth = useAuth();
  provideFeed(auth);
</script>

<div class="home-page">
  {#if !auth.isAuth}
    <BannerContainer>
      <h1 class="logo-font">conduit</h1>
      <p>A place to share your knowledge.</p>
    </BannerContainer>
  {/if}
  <ContainerRow type="page">
    <div class="col-md-9">
      <FeedToggler />
      <HomeArticles />
    </div>

    <PopularTags />
  </ContainerRow>
</div>
