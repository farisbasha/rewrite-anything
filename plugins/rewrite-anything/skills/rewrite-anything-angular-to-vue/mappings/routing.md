---
when: phase=port|fix, mode=web, area=navigation|routing
level: should
check: review
evidence: https://router.vuejs.org/guide/advanced/navigation-guards.html
---
# Routing, guards and resolvers

Angular `Router` routes become Vue Router routes with the same paths. Written from the Vue Router guide
(https://router.vuejs.org/guide/advanced/navigation-guards.html: "`false`: cancel the current navigation"; "`beforeEnter` guards only
trigger when entering the route, they don't trigger when the params, query or hash change") and the sample's
[app.routes.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/app.routes.ts), [profile.routes.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/features/profile/profile.routes.ts). Resolvers are not in the sample:
routing.12 and routing.13 come from the documentation only (https://angular.dev/guide/routing/data-resolvers: a resolver "runs
before a route activates"; "navigation is blocked while resolvers execute"; `withComponentInputBinding` "allows resolved data to be
passed directly as component inputs").

| id | Angular | Vue | Why |
|---|---|---|---|
| routing.01 | `provideRouter(routes)` (path addresses) | `createRouter({ history: createWebHistory(), routes })` | Angular uses path addresses unless `withHashLocation()`; keep the same kind or every link changes. |
| routing.02 | `{ path: 'article/:slug', loadComponent: () => import('...') }` | `{ path: '/article/:slug', component: () => import('...') }` | Vue Router paths start with `/`; lazy components are the same one-liner. |
| routing.03 | `loadChildren` with a `''` parent and `':username'` child | nested `children` with the full path rebuilt (`/profile/:username`, children `''` and `favorites`) | Keep the final addresses identical; the parent component holds a `<RouterView />` where Angular had `<router-outlet>`. |
| routing.04 | the same component on two routes (`''` and `tag/:tag`, `login` and `register`) | the same component on two routes, and the routed page keyed by its route record: `<RouterView v-slot="{ Component, route }"><component :is="Component" :key="route.matched[0]?.path" /></RouterView>` | Angular reuses a routed component only while the route config stays the same (default `RouteReuseStrategy`); Vue reuses it whenever the component is the same, so `/login` to `/register` would keep the sign-in face. A new query or param on the same record keeps the page in both: read them with a watcher (rxjs.05). Corrected by PORT-LOG entry 8. |
| routing.05 | no `**` route | no catch-all route | An unknown address draws the layout with an empty outlet in both. Do not add a not-found page the original does not have. |
| routing.06 | `canActivate: [() => isAuth \|\| router.createUrlTree(['/login'])]` | `beforeEnter: () => auth.isAuthenticated \|\| '/login'` | A returned location redirects, as a `UrlTree` does. |
| routing.07 | `canActivate: [() => !isAuth]` (a guard that returns `false`) | `beforeEnter: () => !auth.isAuthenticated` | `false` cancels the navigation. On the first navigation nothing is drawn in the outlet in both. |
| routing.08 | `canActivate` on a child route (`editor/''`, `editor/:slug`) | `beforeEnter` on each child | `beforeEnter` does not run again when only params change; the sample's guards only depend on the user. |
| routing.09 | `ActivatedRoute.snapshot.params['slug']` | `useRoute().params.slug` | The snapshot is read once in `ngOnInit`; read once in setup too. |
| routing.10 | `route.queryParams` stream (`?feed=following`, `?page=2`) | `useRoute().query` in a watcher | |
| routing.11 | `router.navigate([], { relativeTo: route, queryParams })` | `router.push({ query })` | Drop `page` from the query for page 1, as the sample does. |
| routing.12 | `resolve: { article: articleResolver }` (documentation only) | `beforeEnter` that loads the data and puts it in `to.meta`, or a store action awaited in the guard | The page must not draw before the data, as with a resolver; fetching in `onMounted` draws the page first. |
| routing.13 | `withComponentInputBinding()` passing resolved data as inputs (documentation only) | `props: route => ({ article: route.meta.article })` | Keeps the page a plain component with props. |
| routing.14 | `router.navigate(['/'])` after a request | `router.push('/')` | |
| routing.15 | `routerLink="/"`, `[routerLink]="['/profile', name]"` | `<RouterLink to="/">`, `:to="'/profile/' + name"` | Both render an `<a href>`. |
| routing.16 | `routerLinkActive="active"` | a computed class on `<RouterLink>` or `<a>` (check.06) | Vue Router's own active classes have other names and add `aria-current`. |
