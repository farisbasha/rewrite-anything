---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/redux-to-zustand/proof/PORT-LOG.md
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 React is 18 or later (Zustand 5 needs it). If not, upgrade React alone first and prove that; class components that use `connect` need `class-components-to-hooks` first (`docs.01`).
- pre-port.05 List every slice and reducer: `grep -rnE "createSlice|createReducer|combineReducers|function \w+Reducer" src`; for each case reducer, write down every field it sets or resets (`store.02`).
- pre-port.06 List every side effect: `grep -rnE "redux-saga|takeLatest|takeEvery|createAsyncThunk|redux-thunk|dispatch\(.*=>" src`; for each saga or thunk note its cancellation, debounce and the moment it reads the store (`async.01` to `async.03`).
- pre-port.07 List every read and write of storage and every value computed when a module loads (`localStorage`, `matchMedia`), and keep their format and moment (`store.05`, `mw.02`).
- pre-port.08 Keep every other dependency at its locked version: this pair changes how state is held, nothing else.
- pre-port.09 Copy the original's build configuration unchanged into the port (ESLint and Prettier config, Babel macro config, `.env` files): Create React App reads them, and an `eslint-disable` comment that names a rule fails the build without the plugin config.
