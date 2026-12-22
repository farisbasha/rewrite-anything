---
when: phase=plan|port, mode=web
level: should
check: review
evidence: https://react.dev/reference/react/Component
---
# Docs only: class features the proved application does not use

The Conduit original has none of these, so no rule below has a proof run behind it. Each comes from the upstream page linked in
its row; an application that uses them should turn them into proved rules.

| id | Class | Function component | Why |
|---|---|---|---|
| docs.01 | `componentDidMount` + `componentDidUpdate` + `componentWillUnmount` together | One `useEffect` with the props and state it reads as dependencies, cleanup returning the undo | "defining `componentDidMount`, `componentDidUpdate`, and `componentWillUnmount` together ... is equivalent to calling `useEffect`". First check that `componentDidUpdate` handles every prop `componentDidMount` reads ([Component](https://react.dev/reference/react/Component#migrating-a-component-with-lifecycle-methods-from-a-class-to-a-function)). |
| docs.02 | Code that must run before paint in `componentDidMount`/`DidUpdate` (measuring, scroll) | `useLayoutEffect` | "In the rare cases where it's important for the code to run before browser paint, `useLayoutEffect` is a closer match." |
| docs.03 | `static getDerivedStateFromProps` | Compute from props during render; or `if (prop !== prevProp) { setPrevProp(prop); setState(...) }` during render | "equivalent to calling the `set` function from `useState` during rendering"; usually a `key` or a fully controlled component is simpler ([Component](https://react.dev/reference/react/Component#static-getderivedstatefromprops)). |
| docs.04 | Error boundary (`componentDidCatch`, `static getDerivedStateFromError`) | Keep it a class | "There is currently no way to write an Error Boundary as a function component." Port the rest around it. |
| docs.05 | `getSnapshotBeforeUpdate` | Keep it a class | No hook equivalent ([Hooks FAQ](https://legacy.reactjs.org/docs/hooks-faq.html#do-hooks-cover-all-use-cases-for-classes)). |
| docs.06 | `static contextType` / `this.context` | `useContext(MyContext)`, one call per context | "Reading `this.context` in class components is equivalent to `useContext`"; a class read only one context. |
| docs.07 | `PureComponent` / `shouldComponentUpdate` | `React.memo(Component)` (props only; pass a compare function for a custom `shouldComponentUpdate`) | "React.memo doesn't compare state because there is no single state object to compare" ([Hooks FAQ](https://legacy.reactjs.org/docs/hooks-faq.html#how-do-i-implement-shouldcomponentupdate)). A `shouldComponentUpdate` that also compared state has no direct twin: compare in the parent or split the component. |
| docs.08 | `this.ref = React.createRef()` | `const ref = useRef(null)` | "`createRef` always returns a *different* object"; in a function body it would be new every render ([createRef](https://react.dev/reference/react/createRef)). |
| docs.09 | Instance fields (`this.timer`, `this.isMounted`) | `useRef` | "Conceptually, you can think of refs as similar to instance variables in a class" (Hooks FAQ). A field kept in `useState` re-renders on every write. |
| docs.10 | `this.forceUpdate()` | `const [, bump] = useReducer(x => x + 1, 0)` | "you can use an incrementing counter to force a re-render" (Hooks FAQ); usually a sign the state belongs in state. |
| docs.11 | Several `setState` calls in one handler | Several setters or updaters | Both batch inside a React event handler ([setState](https://react.dev/reference/react/Component#setstate), [useState](https://react.dev/reference/react/useState#setstate-caveats)). |
| docs.12 | `setState(updater, callback)` | An effect on the state the callback read | The setter has no callback; run the follow-up in `useEffect(..., [value])`. |
| docs.13 | Higher-order component or render prop that shares stateful logic | A custom hook (`useX()`), when every user is ported | "Hooks allow you to reuse stateful logic without changing your component hierarchy" ([Hooks intro](https://legacy.reactjs.org/docs/hooks-intro.html)). Keep the HOC while any class still uses it. |
| docs.14 | Code that passed under `StrictMode` as a class | Effects run setup, cleanup, setup in development | "React will run one extra development-only setup+cleanup cycle" ([useEffect](https://react.dev/reference/react/useEffect#caveats)). An effect without a matching cleanup (a subscription, a counter) shows double in development only; production is unchanged. |
| docs.15 | `componentWillMount` used to fetch "before render" | `useEffect`; never fetch in a `useState` initializer or in the body | Initializers and bodies must be pure and run twice under StrictMode ([useState](https://react.dev/reference/react/useState#usestate-caveats)). |
