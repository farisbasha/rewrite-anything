# Proof

One application, Homer (a start page for a home server, Vue 3.5 in the Options API), pre-registered in [PREREG.md](PREREG.md)
before the port was written. The pack's status comes from the proof ledger (`rwa ledger show vue-options-to-composition`), written
only by the hosted run on `main`; nothing on this page is that run.

## Result

No port yet: this page is the pre-registration. The port, its hosted runs and the planted defects follow in their own pull request.

## Not covered

- The connectivity checker going offline and back, and the "get started" page shown without a configuration file.
- The phone menu button, the theme chooser's menu, copying to the clipboard, opening a service with Enter.
- Smart cards refreshing on their timers (frozen clock), the service worker and offline cache of the progressive web app.
- The system dark setting, hover and focus styles, scrolling, other browsers, the real services behind the smart cards.
- TypeScript types, Vuex or Pinia, Vue Router and filters: the application has none of them.
