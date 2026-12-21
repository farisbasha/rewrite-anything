---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/app.config.ts
---
# Before the port

- pre-port.01 The original builds from its pinned commit with its own lockfile, and two captures of it at each viewport match.
- pre-port.02 Every route is listed with its guards, resolvers, children and lazy loading; the list says whether a `**` route exists.
- pre-port.03 Every provider of `app.config.ts` (or the root `NgModule`) is listed: interceptors in order, initializers, router features (`withHashLocation`, `withComponentInputBinding`).
- pre-port.04 Every root service is sorted into state (a Pinia store) or calls (a module), and every stream a template reads is listed.
- pre-port.05 Every form is listed with its controls, validators, `addControl` calls and what disables its submit button.
- pre-port.06 Both sides read the same offline API; the flow reaches every guard, error answer and empty list the inventory lists.
