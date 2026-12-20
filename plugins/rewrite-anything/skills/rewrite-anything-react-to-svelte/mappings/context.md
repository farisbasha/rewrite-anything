---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/frontend/src/context/AuthContext.jsx
---
# Context

Written before the port from the React documentation (https://react.dev/reference/react/createContext), the Svelte documentation
(https://svelte.dev/docs/svelte/context) and the pinned sample ([AuthContext.jsx](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/frontend/src/context/AuthContext.jsx),
[FeedContext.jsx](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/frontend/src/context/FeedContext.jsx)).

| id | React | Svelte | Why |
|---|---|---|---|
| context.01 | `createContext()` + a provider component + `useContext` hook | `setContext(key, obj)` in the component that was the provider, `getContext(key)` in a `useX()` helper; `obj` is a `$state` object | Context is set during component setup only; a plain object does not update its readers. |
| context.02 | `setAuthState(next)` that replaces the whole value | `Object.assign(auth, next)` on the shared `$state` object | Reassigning the variable in the provider does not reach the object the children already hold. |
| context.03 | The provider at the root (`AuthProvider` around `<Routes>`) | `setContext` in `src/routes/+layout.svelte` | The root layout wraps every route, the catch-all too. |
| context.04 | A provider inside one route's element (`FeedProvider` inside `Home`) | `setContext` in that page component, children read it | Its state is created again each time the route mounts, as in React. |
| context.05 | State read from `localStorage` at module load (`const loggedIn = JSON.parse(...)` outside the component) | Read it once in a module-level `const` of a `.js` file, and copy it into the context's `$state` | The original reads the storage once per page load, not per mount. |
