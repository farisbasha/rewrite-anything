---
when: phase=port|fix, mode=web
level: must
check: rwa web compare
evidence: https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/flux-inspired-practice.md
---
# Slices, reducers and the store to Zustand stores

Upstream: [create](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/apis/create.md), [Updating state](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/updating-state.md),
[Flux-inspired practice](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/flux-inspired-practice.md), [Comparison with Redux](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/getting-started/comparison.md),
[Practice with no store actions](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/practice-with-no-store-actions.md). Written before the port from these pages and the
original's source; the port and its proof run are added as evidence when they exist.

| id | Redux | Zustand | Why |
|---|---|---|---|
| store.01 | `createSlice({ name, initialState, reducers })` plus `useXSlice()` | `export const useXStore = create<State & Actions>()((set, get) => ({ ...initialState, action: (...) => set(...) }))`, one store per slice | "Conceptually, Zustand and Redux are quite similar: both are based on an immutable state model" (comparison). One store per former slice keeps each feature's state and actions together, as the slice did. |
| store.02 | A case reducer that changes several fields (`loadRepos`: `loading = true`, `error = null`, `repositories = []`) | One `set({ loading: true, error: null, repositories: [] })` with every field the reducer wrote | The reducer is the specification: a field it reset and the action forgets stays on screen (the list next to an error, the indicator next to the error text). Port field by field. |
| store.03 | Immer mutations in a case reducer (`state.x = v`) | `set({ x: v })` for top-level fields; spread nested levels yourself, or the `immer` middleware (`mw.03`) | "Zustand merges the object you pass to `set` into the current state, one level deep" (updating state). Without Immer a nested mutation changes the object in place and no selector sees a new value. |
| store.04 | Reducers injected at mount (`useInjectReducer`), `combineReducers` of whatever is injected, selectors with `state.x \|\| initialState` | A module-level store, created when its module is imported; drop the injection hook and the `\|\| initialState` fallback | A Zustand store exists before any component renders ("Redux requires your app to be wrapped in a context provider; Zustand does not", comparison); there is no "not injected yet" state to cover. |
| store.05 | `initialState` computed when the slice module loads (`getThemeFromStorage() \|\| 'system'`) | The same expression in the store's initial state, evaluated when the store module loads | Keep the moment of the read: at module load, before the first render, so the first frame already has the saved value. Reading it in an effect paints the default first. Server rendering changes this (`docs.05`). |
| store.06 | `configureStore`, `Provider store={store}`, the saga middleware, the injectors enhancer | Removed | Nothing reads them once every slice is a store; leaving the provider in place keeps Redux in the bundle. |
| store.07 | `dispatch(actions.x(payload))` | `useXStore.getState().x(payload)` in handlers, or the action selected once: `const x = useXStore(s => s.x)` | Actions are stable functions in the state; selecting one never re-renders. Calling through `getState()` reads the newest state ("Always use `set` (or `setState`) to perform updates to your store", flux-inspired practice). |
