<script>
  import dateFormatter from '../helpers/dateFormatter';
  import Avatar from './Avatar.svelte';
  import Link from './Link.svelte';

  let { author, children, createdAt } = $props();

  const linkState = $derived({
    bio: author?.bio,
    followersCount: author?.followersCount,
    following: author?.following,
    image: author?.image,
  });
</script>

<!-- JSX drops the line breaks between these inline elements; a Svelte template keeps one space, so they stay on one line (tpl.05). -->
<div class="article-meta"><Link state={linkState} to={`/profile/${author?.username}`}><Avatar alt={author?.username} src={author?.image} /></Link><div class="info"><Link class="author" state={linkState} to={`/profile/${author?.username}`}>{author?.username}</Link><span class="date">{dateFormatter(createdAt)}</span></div>{@render children?.()}</div>
