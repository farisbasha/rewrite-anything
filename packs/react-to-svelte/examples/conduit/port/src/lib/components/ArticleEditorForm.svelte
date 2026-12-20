<script>
  import { page } from '$app/state';
  import { untrack } from 'svelte';
  import { useAuth } from '../context/auth.svelte.js';
  import { navigate, routeState } from '../link.js';
  import getArticle from '../services/getArticle';
  import setArticle from '../services/setArticle';
  import FormFieldset from './FormFieldset.svelte';

  const emptyForm = { title: '', description: '', body: '', tagList: '' };

  // useState(state || emptyForm): the route state, read once (state.09).
  const form = $state(untrack(() => ({ ...(routeState(page) || emptyForm) })));
  let errorMessage = $state('');
  const auth = useAuth();
  const slug = $derived(page.params.slug);

  function setForm(value) {
    form.title = value.title;
    form.description = value.description;
    form.body = value.body;
    form.tagList = value.tagList;
  }

  // useEffect(..., [headers, isAuth, loggedUser.username, navigate, slug, state]) with its cleanup (state.04, state.06).
  $effect(() => {
    const headers = auth.headers;
    const isAuth = auth.isAuth;
    const username = auth.loggedUser.username;
    const state = routeState(page);
    const current = slug;

    const redirect = () => navigate('/', { replace: true });
    if (!isAuth) {
      redirect();
      return;
    }

    if (state || !current) return;

    getArticle({ headers: $state.snapshot(headers), slug: current })
      .then(({ author, body, description, tagList, title }) => {
        if (author.username !== username) redirect();

        setForm({ body, description, tagList, title });
      })
      .catch(console.error);

    return () => setForm(emptyForm);
  });

  const inputHandler = (e) => {
    form[e.target.name] = e.target.value;
  };

  const tagsInputHandler = (e) => {
    form.tagList = e.target.value.split(/,| /);
  };

  const formSubmit = (e) => {
    e.preventDefault();

    const { body, description, tagList, title } = $state.snapshot(form);
    setArticle({ headers: $state.snapshot(auth.headers), slug, body, description, tagList, title })
      .then((next) => navigate(`/article/${next}`))
      .catch((error) => {
        errorMessage = error;
      });
  };
</script>

<form onsubmit={formSubmit}>
  <fieldset>
    {#if errorMessage}<span class="error-messages">{errorMessage}</span>{/if}
    <FormFieldset placeholder="Article Title" name="title" required value={form.title} handler={inputHandler}></FormFieldset>

    <FormFieldset normal placeholder="What's this article about?" name="description" required value={form.description} handler={inputHandler}></FormFieldset>

    <fieldset class="form-group">
      <textarea class="form-control" rows="8" placeholder="Write your article (in markdown)" name="body" required value={form.body} oninput={inputHandler}></textarea>
    </fieldset>

    <FormFieldset normal placeholder="Enter tags" name="tags" value={form.tagList} handler={tagsInputHandler}>
      <div class="tag-list"></div>
    </FormFieldset>

    <button class="btn btn-lg pull-xs-right btn-primary" type="submit">{slug ? 'Update Article' : 'Publish Article'}</button>
  </fieldset>
</form>
