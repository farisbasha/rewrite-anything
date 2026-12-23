# Mappings and their evidence

The rules of the proved files come from the port of [examples/conduit](../examples/conduit/) (each one is named in
[proof/PORT-LOG.md](../proof/PORT-LOG.md)) and the upstream pages linked below; `not-exercised.md` is upstream pages only.

| Mapping | What it covers | Evidence |
|---|---|---|
| [lifecycle.md](lifecycle.md) | `componentWillMount`, `componentWillUnmount`, `componentWillReceiveProps` to effects; effect order on navigation; hooks before an early return | Port: [examples/conduit/port/src/components](../examples/conduit/port/src/components/); upstream: [Component](https://react.dev/reference/react/Component), [useEffect](https://react.dev/reference/react/useEffect) |
| [state.md](state.md) | `this.state`, `setState` merge, state seeded from props, reading state after a setter | Port: [Settings.js](../examples/conduit/port/src/components/Settings.js), [CommentInput.js](../examples/conduit/port/src/components/Article/CommentInput.js); upstream: [useState](https://react.dev/reference/react/useState), [Hooks FAQ](https://legacy.reactjs.org/docs/hooks-faq.html) |
| [structure.md](structure.md) | constructor-bound handlers, class inheritance, render helpers, `connect` kept, React version | Port: [Profile.js](../examples/conduit/port/src/components/Profile.js), [ProfileFavorites.js](../examples/conduit/port/src/components/ProfileFavorites.js); upstream: [react-redux hooks](https://redux.js.org/react-redux/api/hooks), [Component alternatives](https://react.dev/reference/react/Component#alternatives) |
| [not-exercised.md](not-exercised.md) | `componentDidMount`/`DidUpdate`, `getDerivedStateFromProps`, error boundaries, `getSnapshotBeforeUpdate`, `contextType`, `PureComponent`/`shouldComponentUpdate`, refs, instance fields, `forceUpdate`, batching, setState callbacks, HOCs, StrictMode: **docs only** | Upstream: [Component](https://react.dev/reference/react/Component), [createRef](https://react.dev/reference/react/createRef), [useEffect](https://react.dev/reference/react/useEffect), [Hooks FAQ](https://legacy.reactjs.org/docs/hooks-faq.html), [Hooks intro](https://legacy.reactjs.org/docs/hooks-intro.html) |
