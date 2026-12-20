# Proof

Pre-registered in [PREREG.md](PREREG.md): the Angular RealWorld (Conduit) application (Angular 21.2), 26 states at a phone and a
desktop size. The port and its report come in a later pull request.

Status: experimental until the report is reproduced in this project's CI (the proof ledger decides).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): scrolling, hover and focus, deleting, following and favouriting while
  signed in, saving, editing an existing article, sign-out, the expired-token sign-out, the "unavailable" auth state, the real API,
  other browsers, dark mode, other versions.
- Route resolvers, `NgModule`s and class-based guards: the original does not use them (rules `routing.12`, `routing.13` are from the
  documentation only).
