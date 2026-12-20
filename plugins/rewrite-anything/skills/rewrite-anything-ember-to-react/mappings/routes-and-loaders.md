---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/router.js
---
# Routes, model hooks and redirects

Written before the port from the Ember guides (https://guides.emberjs.com/release/routing/specifying-a-routes-model/,
https://guides.emberjs.com/release/routing/redirection/), the React Router 7 documentation
(https://reactrouter.com/start/data/route-object, https://reactrouter.com/api/utils/redirect) and the pinned sample. The port
confirms or corrects each row; changes are logged in [PORT-LOG.md](../proof/PORT-LOG.md).

| id | Ember | React | Why |
|---|---|---|---|
| routing.01 | `Router.map` with nested `this.route(name, { path }, fn)` | One route object per Ember route in `createBrowserRouter`, nested the same way, with the same `path` segments (`:project/:project_version`, `classes/:class`) | Links, bookmarks and the flow's addresses are the original's; a flatter tree loses the parent's model and layout. |
| routing.02 | `model(params)` that awaits the store | A `loader` that awaits the data layer; the component reads it with `useLoaderData` | Ember renders nothing of the route until `model` resolves; rendering first and fetching in an effect shows an empty page in between. |
| routing.03 | `this.paramsFor('parent')`, `this.modelFor('parent')` | The child loader reads `params` (React Router passes every segment of the match) and awaits the parent's data through the same cached call | React Router runs parent and child loaders in parallel: a child that needs the parent's result must ask the cache, not wait for the parent's element. |
| routing.04 | `redirect()` / `beforeModel` with `router.transitionTo(...)` | `throw redirect(url)` (or `return redirect(url)`) from the loader, with the address Ember would build | A redirect made in a component after render flashes the old page and adds a history entry. |
| routing.05 | `templateName` of another route, a route class that `extends` another | Reuse the same loader helper and the same page component | The namespace page of the sample is the class page; two copies drift. |
| routing.06 | A hook that throws an `Error` with `status` | Throw the same error from the loader; render the `error` template as the `errorElement` of the route whose `error` substate Ember would use | Ember bubbles to the nearest `error` template; in the sample that is the application's, so the error page keeps the header and footer. |
| routing.07 | A catch-all `this.route('not-found', { path: '/*' })` | A `path: '*'` route as the last child of the root | Without it React Router shows its own error page. |
| routing.08 | `LinkTo @route @models` (models relative to the current parent: `@model='Component'` under `project-version`) | Build the full address from the current params plus the given models; mark the link `active` when the address matches, as `LinkTo` does | `LinkTo` with fewer models than segments fills the missing ones from the current route; React Router's `Link` does not. |
| routing.09 | `@current-when` | Compute the `active` class from that condition instead of the address | The project links of the sample are active for the current project, not for their own address. |
| routing.10 | Query parameters bound to a controller (`queryParams = [{ visibilityFilter: 'show' }]`) with a getter/setter | Read and write `useSearchParams`; the default value writes no parameter | Ember leaves a parameter at its default out of the address. |
| routing.11 | `ember-router-scroll` (a transition starts at the top of the page) | `useEffect(() => { window.scrollTo(0, 0); }, [location.pathname])`, with a block body | Current Chrome returns a promise from `scrollTo`; an arrow that returns it hands React a cleanup that is not a function, and the first navigation ends in the error page (port log entry 4). |
