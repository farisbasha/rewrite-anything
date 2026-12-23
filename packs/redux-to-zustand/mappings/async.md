---
when: phase=port|fix, mode=web
level: must
check: rwa web compare
evidence: https://github.com/redux-saga/redux-saga/blob/d070f8dd15287d4b3cd50eadb9c409f739290e36/docs/API.md
---
# Sagas and thunks to async actions

Upstream: [redux-saga API](https://github.com/redux-saga/redux-saga/blob/d070f8dd15287d4b3cd50eadb9c409f739290e36/docs/API.md)
(`takeLatest`, `delay`, `select`), [create](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/reference/apis/create.md), [Flux-inspired practice](https://github.com/zustandjs/zustand-website/blob/cb539cf8a8414eb6b328a85c71f6bb346c71f0eb/docs/en/learn/guides/flux-inspired-practice.md).

| id | Redux | Zustand | Why |
|---|---|---|---|
| async.01 | `takeLatest(actions.loadRepos.type, getRepos)` | An async action that takes a request number when it starts (`const id = ++latest`) and checks `id === latest` after every `await` before it calls `set` | `takeLatest` "automatically cancels any previous `saga` task started previously if it's still running". A plain async function is never cancelled: an older answer that arrives late overwrites the newer one (state repos-latest-wins). |
| async.02 | `yield delay(500)` at the start of the worker | `await new Promise(r => setTimeout(r, 500))`, then the latest-wins check | With `takeLatest`, the delay is a debounce: every keystroke restarts it. Keep it, or every keystroke sends a request. |
| async.03 | `yield select(selectUsername)` after the delay | `get().username` after the `await` | The saga reads the store after the wait, not the value the action was called with; port the same moment. |
| async.04 | `yield put(actions.reposLoaded(repos))` / `put(actions.repoError(type))` in each branch | `set({ repositories: repos, loading: false })` / `set({ error: type, loading: false })`, same branches in the same order | Each `put` is one reducer (`store.02`); keep the branch order of the `try`/`catch` (404, `Failed to fetch`, other). |
| async.05 | A dispatch in a mount effect (`useEffectOnMount(() => dispatch(loadRepos()))`) | The same effect calling the store's action | The store exists at import, but the load still belongs to the component's mount: moving it into the store's creation would start it before the page is shown, and on every import. |
| async.06 | Cancellation of the saga task | Cancellation of the result only; the request still runs | A cancelled saga stops at its next effect; the `fetch` it started is not aborted either. Add an `AbortController` only if the original aborted. |
| async.07 | A thunk (`dispatch(fetchX())` with `(dispatch, getState) => ...`, or `createAsyncThunk`) | An async function in the store using `set` and `get` | **Docs only** (not exercised by the proof): the thunk's `pending` / `fulfilled` / `rejected` reducers become `set` calls at the same points (`store.02`). |
