# Proof

Pre-registered in [PREREG.md](PREREG.md): the AngularJS RealWorld (Conduit) application (AngularJS 1.5.11), 26 states at a phone and
a desktop size. The port and its report come in a later pull request.

Status: experimental until the report is reproduced in this project's CI (the proof ledger decides).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): scrolling, hover and focus, deleting, following and favouriting while
  signed in, saving, publishing, sign-out, the page title, the real API, other browsers, dark mode, other versions.
- `ngRoute`, `ng-controller` with `$scope`, custom filters, factories, `$timeout`, `ngAnimate`: the original does not use them (rows
  marked *docs only*); the second application (`angular/angular-phonecat`) is the candidate that does.
