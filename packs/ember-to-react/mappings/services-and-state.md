---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/services/filter-data.js
---
# Services, controllers and tracked state

Written before the port from the Ember guides (https://guides.emberjs.com/release/services/,
https://guides.emberjs.com/release/in-depth-topics/autotracking-in-depth/), the React documentation
(https://react.dev/reference/react/useSyncExternalStore, https://react.dev/reference/react/useMemo) and the sample's
[services](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/services) and [controllers](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/controllers).

| id | Ember | React | Why |
|---|---|---|---|
| state.01 | A `Service` with `@tracked` fields, injected in routes, controllers and components | One module-level store per service with `subscribe` and `getSnapshot`, read with `useSyncExternalStore`; loaders read it directly | A service outlives routes; React state in a component is lost when the route changes, and loaders cannot call hooks. |
| state.02 | A service flag flipped by an action (`togglePrivateClasses`) | A store function that sets the flag and notifies | Every reader (sidebar, page) updates together, as autotracking does. |
| state.03 | A controller getter that reads the model and services (`shownClassesIDs`) | A plain function, or `useMemo` when it is costly, in the route's component | Ember recomputes it when a tracked input changes; so does a render from state. |
| state.04 | Controller state that survives leaving and re-entering the route (controllers are singletons) | Keep it in the service store, not in component state | A filter set on one class page stays set on the next one in the original. |
| state.05 | A query parameter setter that writes into a service (`set visibilityFilter`) | When the parameter is in the address, write it into the store before rendering the page (in the loader) | The first render must already use it, or the page renders twice. |
| state.06 | Constants and state read only at boot (`ember-rfc176-data` mappings, config) | Module constants | No subscription needed. |
| state.07 | A query parameter the controller changes itself (a checkbox writes the service, Ember serialises the getter) | Do not write the address back into the service on that navigation | Ember copies the address into the controller only on entering a route or an outside change; writing it back reset `show` to its default and brought the inherited members back (port log entry 7). |
