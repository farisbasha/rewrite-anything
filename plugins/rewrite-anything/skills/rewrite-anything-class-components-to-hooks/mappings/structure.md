---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/class-components-to-hooks/examples/conduit/port/src/components/Profile.js
---
# Component structure

Proved on the Conduit port; upstream: [Component](https://react.dev/reference/react/Component#alternatives),
[react-redux hooks](https://redux.js.org/react-redux/api/hooks).

| id | Class | Function component | Why |
|---|---|---|---|
| structure.01 | Handlers bound in the constructor (`this.submitForm = ev => ...`) | `const submitForm = ev => ...` in the body | A new closure each render reads the current props, as `this.props` did at call time. |
| structure.02 | `class B extends A` overriding methods (`componentWillMount`, `renderTabs`) | One function component; each overridden method becomes a prop with A's version as the default (`load`, `Tabs`) | A function component cannot be extended. ProfileFavorites passes its own load and tabs to Profile. |
| structure.03 | `render()` helpers (`renderTabs()`) | Small components or plain functions in the module | Keep the markup byte for byte; only the call site changes. |
| structure.04 | `connect(mapStateToProps, mapDispatchToProps)(Class)` | The same `connect(...)` around the function | Keep the store layer: `connect` works with function components ("The existing `connect` API still works"). `useSelector` needs react-redux 7.1 or later, which is a library upgrade, not part of this pair. |
| structure.05 | A class with only `render()` (Header, ListErrors) | `const X = props => { ... }` | Mechanical; do it first, it shrinks the list. |
| structure.06 | Same React version on both sides | Check that the version has hooks (16.8 or later) before the port; bump only React and react-dom if it does not | A range like `^16.3.0` already resolves to 16.14.0; the Conduit port kept every version of the lockfile. |
