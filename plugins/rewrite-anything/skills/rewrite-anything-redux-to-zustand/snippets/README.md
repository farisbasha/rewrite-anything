# Snippets

The flow file and the capture and compare loop are the same as in the other web packs; the proof's whole flow is
[examples/react-boilerplate-cra/flow.json](../examples/react-boilerplate-cra/flow.json).

A `takeLatest` saga with a debounce, as an async store action (`async.01` to `async.04`). Written from the redux-saga and Zustand
pages that `mappings/async.md` cites; the port's own version comes with the port.

```ts
let latest = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

loadRepos: async () => {
  const id = ++latest;
  set({ loading: true, error: null, repositories: [] }); // every field the reducer set (store.02)
  await sleep(500); // the saga's delay: a debounce under takeLatest (async.02)
  if (id !== latest) return; // a newer call started: this one is "cancelled" (async.01)
  const username = get().username; // read after the wait, like select (async.03)
  // ... fetch, then `if (id !== latest) return;` again before each set (async.04)
},
```
