---
when: phase=port|fix, mode=web
level: must
check: rwa web compare
evidence: packs/class-components-to-hooks/examples/conduit/port/src/components/
---
# Lifecycle methods to effects

Proved on the Conduit port (`examples/conduit/port` (examples/conduit/port, added with the port)); upstream:
[Component](https://react.dev/reference/react/Component), [useEffect](https://react.dev/reference/react/useEffect).

| id | Class | Function component | Why |
|---|---|---|---|
| lifecycle.01 | `componentWillMount() { load() }` + `componentWillUnmount() { unload() }` | `useEffect(() => { load(); return () => unload(); }, [])` | One effect per load/unload pair; the empty list keeps "once per mount". Home, Article, Profile, Editor of the port. |
| lifecycle.02 | Side effect in `componentWillMount` (ran before the first render) | The same code in an effect, which runs after the first commit | The first render now sees the store before the load: the render must already cope with "not loaded yet" (`if (!article) return null`, `Loading...`). Check every render path for it before you port. |
| lifecycle.03 | `componentWillUnmount() { this.props.onUnload() }` alone | `useEffect(() => () => onUnload(), [])` | Login and Register only unload; the cleanup of an effect with no setup is the whole method. |
| lifecycle.04 | `componentWillReceiveProps(next) { if (next.redirectTo) ... }` | `useEffect(() => { if (redirectTo) ... }, [redirectTo])` | When the method only reacts to one prop changing, depend on that prop (App's redirect after sign-in). |
| lifecycle.05 | `componentWillReceiveProps(next)` that does NOT compare with `this.props` | `const mounted = useRef(false); useEffect(() => { if (!mounted.current) { mounted.current = true; return; } ... }, [props])` | It runs on every re-render of the parent, even with equal props (upstream: "does not mean that the component has received *different* props"). A new `props` object marks a parent re-render; the component's own `setState` keeps the same object. Depending on the one prop it reads (`[currentUser]`) drops the runs where the parent re-rendered with the same user (SettingsForm: the flow does not reach such a re-render, see PORT-LOG). |
| lifecycle.06 | `componentWillReceiveProps(next)` comparing `this.props.x` with `next.x` | `const prev = useRef(x); useEffect(() => { const before = prev.current; prev.current = x; if (before !== x) ... }, [x])` | `this.props` inside the method is the PREVIOUS value; keep it in a ref. Editor loads `this.props.match.params.slug` there (the previous slug, a bug of the original); the port keeps the bug. |
| lifecycle.07 | A lifecycle that reads `this.props.match.params.x` once at mount | An effect with `[]`, not `[x]` | Port what the class reacted to, not what would be correct: Profile does not reload when the address changes to another profile of the same route; adding `[username]` changes behaviour. |
| lifecycle.08 | Navigation from page A to page B: B's `componentWillMount` ran BEFORE A's `componentWillUnmount` | B's mount effect runs AFTER A's cleanup | When load and unload act on the same store slice (Profile to ProfileFavorites), the order flips. Check that the final state does not depend on it; here both loads are asynchronous, so the settled page is the same (states `article-from-list`, `profile-tab-switch`). |
| lifecycle.09 | Hooks called after an early `return null` of `render()` | Every hook before the first `return` | A hook after a conditional return breaks the rules of hooks; the class could return early anywhere. |
