<script>
  // App.jsx: the pathless layout route with the header and footer around <Outlet /> (routing.02).
  import Footer from '#lib/components/Footer.svelte';
  import Navbar from '#lib/components/Navbar.svelte';

  let { children } = $props();
</script>

<header>
  <Navbar />
</header>
<main>
  {@render children()}
</main>
<footer>
  <Footer />
</footer>
