---
when: phase=port|fix, mode=web
level: must
check: rwa web compare
evidence: https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/migrations/migrating-to-v5.md
---
# Selectors and equality

Upstream: [useShallow](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/hooks/use-shallow.md), [Prevent re-renders with useShallow](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/prevent-rerenders-with-use-shallow.md),
[Migrating to v5](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/migrations/migrating-to-v5.md), [shallow](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/apis/shallow.md),
[react-redux hooks](https://github.com/reduxjs/react-redux/blob/7b9c302c827718ea4abd6dc66ba3dccce38495b2/docs/api/hooks.md).

| id | Redux | Zustand | Why |
|---|---|---|---|
| select.01 | `useSelector(selectUsername)` with `selectUsername = createSelector([selectDomain], s => s.username)` | `useRepoFormStore(s => s.username)`, one field per call | A field read needs no memoisation; the store hook compares the result with `Object.is`, as `useSelector` "uses strict `===` reference equality checks by default" (react-redux hooks). |
| select.02 | Several fields read in one selector that builds an object or array (`useSelector(s => ({ a: s.a, b: s.b }), shallowEqual)`) | `useStore(useShallow(s => ({ a: s.a, b: s.b })))`, or one call per field | Zustand 5: "If a selector returns a new reference, it may cause infinite loops", with "Maximum update depth exceeded" (migrating to v5). `useShallow` "returns a memoized version of a selector function using a shallow comparison". |
| select.03 | A memoised derived selector (`selectTheme`: `system` to the light or dark theme object) | A plain selector that returns an existing object (`s => s.selected === 'system' ? (isSystemDark ? themes.dark : themes.light) : themes[s.selected]`) | The result is one of two module constants, so it is stable without `createSelector`. A derived value that builds a new object needs `useShallow` or `useMemo` over stable inputs (`select.02`). |
| select.04 | A custom `equalityFn` passed to `useSelector` | `useShallow` for shallow equality; `createWithEqualityFn` from `zustand/traditional` for any other function | "The `create` function in v5 does not support customizing the equality function" (migrating to v5). |
| select.05 | A selector reused in a saga (`yield select(selectUsername)`) | `get().username` inside the store's action, or `useStore.getState().username` outside it | The saga read the store at that moment; `get()` does the same (`async.03`). |
