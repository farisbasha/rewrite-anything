---
when: phase=port|fix, mode=web, area=state|services|rxjs
level: should
check: review
evidence: https://pinia.vuejs.org/core-concepts/
---
# Services, DI and RxJS

Angular services provided in root become Pinia stores (shared state) or plain modules and composables (stateless calls). RxJS
streams become refs, computed values and watchers. Written from the Pinia docs (https://pinia.vuejs.org/core-concepts/), the Vue
reactivity guide (https://vuejs.org/guide/essentials/watchers.html) and the sample's
[user.service.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/core/auth/services/user.service.ts) and [home.component.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/features/article/pages/home/home.component.ts).

| id | Angular | Vue | Why |
|---|---|---|---|
| state.01 | `@Injectable({ providedIn: 'root' })` service that holds state (`UserService`) | a Pinia store (`defineStore('user', () => { ... })`) | One instance per application, like a root provider. |
| state.02 | a stateless service (`ArticlesService`, `TagsService`) | a module of async functions that call the fetch wrapper (http.01) | No class and no injection: import the function. |
| state.03 | constructor injection, `inject(X)` | `useXStore()` or an import, inside `<script setup>` or another store | Call `useStore()` inside setup or a guard, never at module top level before `app.use(pinia)`. |
| state.04 | `signal(v)`, `.set`, `.update` | `ref(v)`, `.value =` | Replace the object on update (`a.value = { ...a.value, x }`) where Angular replaced it, so watchers fire alike. |
| state.05 | `computed(() => ...)` (signals) | `computed(() => ...)` | Same idea, same laziness. |
| rxjs.01 | `BehaviorSubject<T>` + `asObservable()` | a `ref<T>` in the store, exposed read-only | Every reader sees the current value at once, as `BehaviorSubject` replays it. |
| rxjs.02 | `.pipe(distinctUntilChanged())` | nothing | A `ref` set to the same primitive triggers no effect. |
| rxjs.03 | `isAuthenticated = currentUser.pipe(map(u => !!u))` | `const isAuthenticated = computed(() => !!user.value)` | Templates and guards read it the same way. |
| rxjs.04 | `obs$ \| async` in a template | read the store's ref or computed in the template | The template must follow the store: copying the value once at mount freezes it (defect `header-reads-once`). |
| rxjs.05 | `combineLatest([user$, route.params, route.queryParams]).subscribe(...)` | `watch(() => [auth.isAuthenticated, route.params.tag, route.query.feed, route.query.page], ..., { immediate: true })` | The callback runs once at once and again when any input changes, like `combineLatest` over replaying sources. |
| rxjs.06 | `switchMap` from a click to a request | `async` handler; keep a request counter or an `AbortController` when a later click must win | The sample's buttons call the request once per click. |
| rxjs.07 | `switchMap` over `isAuthenticated` in a click handler (`favorite-button`, `follow-button`) | read `auth.isAuthenticated` once in the handler, then navigate or request | The Angular subscription stays open and can fire again on a later sign-in; the sample's visible result is one navigation. |
| rxjs.08 | `tap(() => loaded.set(true))` before the template reads the stream | set the flag in the same function that stores the answer | The flag and the data change in one tick, as with `tap`. |
| rxjs.09 | `shareReplay(1)` | keep the promise or the result in a variable | Only where the sample reuses one answer. |
| rxjs.10 | `timer(ms).subscribe(...)` retry with backoff | `setTimeout`, cleared on sign-in and sign-out | The sample's "unavailable" retry; not reached by the proof. |
| rxjs.11 | `catchError(() => EMPTY)` | `try { } catch { }` that returns nothing | `EMPTY` completes without a value: nothing is drawn, no error is shown. |
