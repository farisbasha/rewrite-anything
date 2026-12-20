// FeedContext.jsx: provided by the home page, read by the feed toggler, the tag buttons and the list (context.04).
import { getContext, setContext } from 'svelte';

const KEY = Symbol('feed');

export function provideFeed(auth) {
  const feed = $state({
    tabName: auth.isAuth ? 'feed' : 'global',
    tagName: '',
  });

  // useEffect(() => setTab(...), [isAuth]): runs on mount and whenever the auth state flips.
  $effect(() => {
    const isAuth = auth.isAuth;
    feed.tabName = isAuth ? 'feed' : 'global';
  });

  // The tag (or tab) name is the clicked element's text, as in the original.
  feed.changeTab = (e, tabName) => {
    const tagName = e.target.innerText.trim();

    feed.tabName = tabName;
    feed.tagName = tagName;
  };

  setContext(KEY, feed);
  return feed;
}

export function useFeedContext() {
  return getContext(KEY);
}
