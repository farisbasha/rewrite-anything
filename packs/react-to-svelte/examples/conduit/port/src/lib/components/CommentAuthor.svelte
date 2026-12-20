<script>
  import Avatar from './Avatar.svelte';
  import Link from './Link.svelte';

  let { bio, followersCount, following, image, username } = $props();
</script>

<Link class="comment-author" state={{ bio, followersCount, following, image }} to={`/profile/${username}`}><Avatar alt={username} className="comment-author-img" src={image} /></Link>{' '}<Link class="comment-author" state={{ bio, followersCount, following, image }} to={`/profile/${username}`}>{username}</Link>
