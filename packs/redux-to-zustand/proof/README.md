# Proof

One application, the React Boilerplate CRA template (Redux Toolkit slices, redux-saga, redux-injectors), pre-registered in
[PREREG.md](PREREG.md) before the port was written. The pack's status comes from the proof ledger (`rwa ledger show redux-to-zustand`),
written only by the hosted run on `main`; nothing on this page is that run.

## Result

No port yet: this page is the pre-registration. The port, its hosted runs and the planted defects follow in their own pull request.

## Not covered

- The number and order of requests (the debounce), Redux DevTools, intermediate renders and re-render counts.
- The language switch, the system theme in a dark browser, hover and focus, animations, other browsers, the real GitHub API.
- `connect`, thunks, RTK Query, cross-slice selectors, server rendering and hydration, tests: the original has none of them
  (`mappings/not-exercised.md`, documentation only).
