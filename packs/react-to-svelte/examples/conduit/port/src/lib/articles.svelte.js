// hooks/useArticles.js -> a function that owns $state and an $effect, read through getters (state.07).
import { useAuth } from './context/auth.svelte.js';
import getArticles from './services/getArticles';

/** `args` is a function so the effect reads the current location, tab, tag and username (state.04). */
export function useArticles(args) {
  const data = $state({ articles: [], articlesCount: 0 });
  let loading = $state(true);
  const auth = useAuth();

  $effect(() => {
    const headers = auth.headers;
    const { location, tabName, tagName, username } = args();
    if (!headers && tabName === 'feed') return;

    loading = true;

    getArticles({ headers: $state.snapshot(headers), location, tabName, tagName, username })
      .then(setArticlesData)
      .catch(console.error)
      .finally(() => {
        loading = false;
      });
  });

  function setArticlesData(next) {
    const value = typeof next === 'function' ? next($state.snapshot(data)) : next;
    data.articles = value.articles;
    data.articlesCount = value.articlesCount;
  }

  return {
    get articles() {
      return data.articles;
    },
    get articlesCount() {
      return data.articlesCount;
    },
    get loading() {
      return loading;
    },
    setArticlesData,
  };
}
