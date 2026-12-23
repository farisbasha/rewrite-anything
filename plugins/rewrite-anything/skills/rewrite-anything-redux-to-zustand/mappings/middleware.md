---
when: phase=port|fix, mode=web
level: should
check: rwa web compare
evidence: https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/middlewares/persist.md
---
# Middleware: devtools, persistence, Immer

Upstream: [devtools](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/middlewares/devtools.md), [persist](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/middlewares/persist.md),
[immer](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/middlewares/immer.md), [redux](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/middlewares/redux.md), [Migrating to v5](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/migrations/migrating-to-v5.md).

| id | Redux | Zustand | Why |
|---|---|---|---|
| mw.01 | `configureStore({ devTools: ... })` | `devtools(stateCreator, { name })` | `enabled` "Defaults to `true` in development mode, and defaults to `false` in production mode" (devtools); the RTK flag of the original also kept it off in production. No trace in the page: not compared. |
| mw.02 | A hand-written `localStorage` write next to the dispatch (`saveTheme(v); dispatch(changeTheme(v))`) and a raw value read into the initial state | Keep both: write the same key and raw value in the action, read it in the initial state (`store.05`) | `persist` writes JSON with a version under its `name` ("Default: `createJSONStorage(() => window.localStorage)`", "The version of the persisted state, written next to it in storage") and `createJSONStorage` "relies on `JSON.parse`": a raw `dark` saved by the original does not parse, so users lose their choice. Use `persist` only with a custom storage that reads the old format, or a migration. |
| mw.03 | `createSlice` reducers written as mutations (Immer inside RTK) | Spreads (`store.03`), or `immer(stateCreator)` from `zustand/middleware/immer` | "In order to use `immer` from `zustand/middleware/immer` you need to install the `immer` library" (immer): RTK brought Immer; a port that drops RTK must add it or stop mutating. |
| mw.04 | A large reducer you cannot rewrite yet | `redux(reducer, initialState)` from `zustand/middleware` as a step | "`redux` middleware lets you update a store through actions and reducers just like Redux"; components then call `dispatch` on the store, and actions move into the store one by one. |
| mw.05 | `persist` in Zustand 4 writing the initial state at creation | Zustand 5 writes only on the first update | "the `persist` middleware stored the initial state during store creation. This behavior has been removed in v5" (migrating to v5): code that expected the key to exist after load must not. |
