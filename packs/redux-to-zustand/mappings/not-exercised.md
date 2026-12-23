---
when: phase=plan|port, mode=web
level: should
check: review
evidence: https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/ssr-and-hydration.md
---
# Not exercised by the proof (documentation only)

The original does not use these; each rule comes from the page it names and has no proof behind it.

| id | Redux | Zustand | Why |
|---|---|---|---|
| docs.01 | `connect(mapStateToProps, mapDispatchToProps)(Component)` | The store hook in the component, one selection per prop (`select.01`), actions from the store (`store.07`) | `useSelector()` "does not prevent the component from re-rendering due to its parent re-rendering, even if the component's props did not change", unlike `connect()` ([react-redux hooks](https://github.com/reduxjs/react-redux/blob/7b9c302c827718ea4abd6dc66ba3dccce38495b2/docs/api/hooks.md)); a store hook behaves like `useSelector`. Wrap in `React.memo` where `connect` stopped re-renders that matter. A class component cannot call the hook: port it to a function first. |
| docs.02 | `combineReducers` of several slices that act on one action | One store per feature, or the slices pattern: "You can divide your main store into smaller individual stores to achieve modularity", combined into "one bounded store" ([slices pattern](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/slices-pattern.md)) | One action that several reducers answered becomes one function that updates "multiple stores, at the same time, in a single function". |
| docs.03 | `createAsyncThunk` with `extraReducers` | `async.07` | The three lifecycle actions become `set` calls at the start, after success and in the `catch`. |
| docs.04 | One Redux store per request in server rendering | "Create a store per request. A module-level store lives as long as the server process, so every request (and every user) would share it" ([SSR and hydration](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/ssr-and-hydration.md)); a vanilla `createStore` in context ([initialize state with props](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/initialize-state-with-props.md), [Next.js](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/nextjs.md)) | A module-level `create` store, fine in this client-only original, leaks state between users on a server. |
| docs.05 | Initial state read from `localStorage` when the module loads (`store.05`) under server rendering | "Read browser-only data after hydration. Values from `localStorage`, `window` or the current time differ between the server and the client. Apply them after the component has mounted." (SSR and hydration) | Reading at module load on the server throws or differs from the client. |
| docs.06 | Tests that build a fresh Redux store per test | Reset every store between tests (the guide's `storeResetFns` mock of `zustand`) ([testing](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/testing.md)) | Module-level stores keep state across tests that import them. |
| docs.07 | RTK Query, `redux-persist`, `redux-observable` | Out of this pack | Each is its own migration (a data-fetching library, `mw.02`, streams); port them on their own and prove each. |
