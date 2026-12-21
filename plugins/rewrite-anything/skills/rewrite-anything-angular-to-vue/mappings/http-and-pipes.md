---
when: phase=port|fix, mode=web, area=data|pipes
level: should
check: review
evidence: https://angular.dev/api/core/Component
---
# HTTP, interceptors, the initializer and pipes

`HttpClient` with functional interceptors becomes one fetch wrapper; the app initializer becomes an awaited call before `mount`;
pipes become functions. Written from the sample's [interceptors](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/core/interceptors/error.interceptor.ts),
[app.config.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/app.config.ts), [markdown.pipe.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/shared/pipes/markdown.pipe.ts) and the Vue migration notes on filters
(https://v3-migration.vuejs.org/breaking-changes/filters.html: "Filters are removed from Vue 3.0 and no longer supported"; "we recommend replacing them with computed
properties or methods").

| id | Angular | Vue | Why |
|---|---|---|---|
| http.01 | `provideHttpClient(withInterceptors([api, token, error]))` | one `request(method, path, body?)` function that does the three in the same order | Every call goes through it; a call that bypasses it loses the token. |
| http.02 | `apiInterceptor`: `req.clone({ url: base + req.url })` | `fetch(base + path)`, `base` from `import.meta.env.VITE_*` | Bake the same address in at build time. |
| http.03 | `tokenInterceptor`: `Authorization: Token <jwt>` when a token is stored | the same header, read from `localStorage` on every call | Read it per call: the token changes at sign-in. |
| http.04 | `errorInterceptor`: `{ ...body, status }`, a network fallback message, `purgeAuth()` on 401 except `/user` | throw the same object from the wrapper, call the store's `purgeAuth()` on the same condition | Pages read `err.errors` for the error list; the 401 rule signs the visitor out. |
| http.05 | `HttpParams` from a filters object | `URLSearchParams` in the same key order | The order of `limit`, `offset`, `tag` is the request the mock sees. |
| http.06 | `provideAppInitializer` that waits for `GET /user` when a token is stored | `await auth.init()` before `app.use(router)`'s first navigation and `app.mount()` | Guards run on the first navigation; without the wait they see no user and redirect a signed-in visitor. |
| pipe.01 | `{{ d \| date: 'longDate' }}` | `new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })` | `longDate` in the `en-US` locale is "November 1, 2020". |
| pipe.02 | `{{ today \| date: 'yyyy' }}` | `String(new Date(today).getFullYear())` | |
| pipe.03 | a custom pure pipe (`defaultImage`) | a plain function imported where used: `defaultImage(src)` | Vue 3 has no filters. |
| pipe.04 | `markdown` pipe: `marked.parse` then `DomSanitizer.sanitize(SecurityContext.HTML, ...)`, through `\| async` | a computed or watcher that runs `marked.parse` and a sanitiser, `v-html` on the same `<div>` | `v-html` inserts raw HTML: without a sanitiser an article body can run script. The async pipe draws `''` first. |
| pipe.05 | `\| async` on an observable | the ref the request fills | Starts as `null`/`''`, like `async` before the first value. |
