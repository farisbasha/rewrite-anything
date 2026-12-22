---
when: phase=port|fix, mode=web
level: must
check: rwa web compare
evidence: packs/class-components-to-hooks/examples/conduit/port/src/components/Settings.js
---
# this.state and setState to useState

Proved on the Conduit port (Settings form, comment form); upstream:
[Component setState](https://react.dev/reference/react/Component#setstate), [useState](https://react.dev/reference/react/useState),
[Hooks FAQ](https://legacy.reactjs.org/docs/hooks-faq.html#should-i-use-one-or-many-state-variables).

| id | Class | Function component | Why |
|---|---|---|---|
| state.01 | `this.setState({ field: value })` on an object state | `setState(prev => ({ ...prev, field: value }))` | `setState` "will be shallowly merged into `this.state`"; a `useState` setter replaces the value ("when we update a state variable, we replace its value"). Without the spread the other fields of the form become `undefined`. |
| state.02 | `this.state = {...}` in the constructor, then `Object.assign(this.state, fromProps)` in `componentWillMount` | `useState(() => ({ ...defaults, ...fromProps(props) }))` | The class seeded the state from props before the first render; a lazy initializer does the same at the first render, so the first frame already shows the user's values (state `settings-filled`). An effect that copies props into state paints empty fields first. |
| state.03 | A single-field state `{ body: '' }` | `const [body, setBody] = useState('')` | One variable per independent field is simpler and needs no merge; keep an object only where the class passed the whole state on (SettingsForm submits `Object.assign({}, this.state)`). |
| state.04 | `this.setState({ body: '' })` right after reading `this.state.body` in a handler | Read the variable, then call the setter | The variable of the current render keeps the old value after the setter ("only updates the state variable for the *next* render"); read before you reset (CommentInput posts, then empties). |
| state.05 | An updater reading `ev.target.value` | Read `ev.target.value` into a constant before `setState(prev => ...)` | The updater runs later, during the next render; read the event in the handler. |
| state.06 | `disabled={this.state.inProgress}` where the state never has `inProgress` | `disabled={state.inProgress}` (always enabled) | Port the bug as it is: the Settings button of the original is never disabled. |
