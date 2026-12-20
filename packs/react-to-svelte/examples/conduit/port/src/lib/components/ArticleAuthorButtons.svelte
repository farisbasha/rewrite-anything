<script>
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate } from '../link.js';
  import deleteArticle from '../services/deleteArticle';
  import Link from './Link.svelte';

  let { body, description, slug, tagList, title } = $props();
  const auth = useAuth();

  const handleClick = () => {
    if (!auth.isAuth) return alert('You need to login first');

    const confirmation = window.confirm('Want to delete the article?');
    if (!confirmation) return;

    deleteArticle({ headers: $state.snapshot(auth.headers), slug })
      .then(() => navigate('/'))
      .catch(console.error);
  };
</script>

<button class="btn btn-sm" style:color="#d00" onclick={handleClick}><i class="ion-trash-a"></i> Delete Article</button>{' '}<button class="btn btn-sm" style:color="#777"><Link class="nav-link" state={{ body, description, tagList, title }} to={`/editor/${slug}`}><i class="ion-edit"></i> Edit Article</Link></button>{' '}
