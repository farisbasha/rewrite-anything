---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://svelte.dev/docs/svelte/$effect
---
# Hooks to runes: state, derived values and effects

Written before the port from the React documentation (https://react.dev/reference/react/useState,
https://react.dev/reference/react/useEffect), the Svelte 5 documentation (https://svelte.dev/docs/svelte/$state,
https://svelte.dev/docs/svelte/$derived, https://svelte.dev/docs/svelte/$effect) and the pinned sample
([hooks/useArticles.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/frontend/src/hooks/useArticles.js)).

| id | React | Svelte | Why |
|---|---|---|---|
| state.01 | `const [x, setX] = useState(init)` | `let x = $state(init)`; every `setX(v)` becomes `x = v` | A `$state` variable is read and written directly; there is no setter. |
| state.02 | `setX((prev) => ({ ...prev, a }))` | `x.a = a` on a `$state` object, or `x = { ...x, a }` | `$state` objects are deep proxies: a property write updates what reads that property. |
| state.03 | A value computed in the render body from props or state | `const y = $derived(expr)` | A plain `const` in a Svelte script runs once; it does not follow later changes. |
| state.04 | `useEffect(fn, [a, b])` | `$effect(() => { ... })` that reads `a` and `b` synchronously, before any `await` | The effect tracks what it reads synchronously; "values that are read asynchronously, after an `await`, will not be tracked". |
| state.05 | `useEffect(fn, [])` that fetches on mount | `onMount` or an `$effect` that reads no state | An effect that reads state it also writes runs again in a loop. |
| state.06 | An effect's cleanup (`return () => ...`) | Return the same function from `$effect` | It "will run immediately before the effect re-runs" and on unmount, as in React. |
| state.07 | A custom hook (`useArticles`) that returns state and a setter | A `.svelte.js` module function that creates `$state`, an `$effect`, and returns an object with getters | Destructuring a returned `$state` value copies it; getters keep it live. |
| state.08 | Props (`function C({ a, b })`) | `let { a, b } = $props()` | Destructured props stay reactive in Svelte 5; do not copy them into `$state` unless the original copies them into `useState`. |
| state.09 | `useState(propValue)` (the prop read once at mount) | `let x = $state(untrack(() => propValue))` | React reads the initial value once; keep that, a later prop change does not reset it. |
