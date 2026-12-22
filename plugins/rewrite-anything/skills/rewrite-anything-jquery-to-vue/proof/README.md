# Proof

One application, a multi-page jQuery job board, pre-registered in [PREREG.md](PREREG.md) before the port was written. The pack's
status comes from the proof ledger (`rwa ledger show jquery-to-vue`), written only by the hosted run on `main`; nothing on this page
is that run.

## Result

No port yet: this page is the pre-registration. The port, its hosted runs and the planted defects follow in their own pull request.

## Not covered

- The content of the three carousel photographs (replaced by placeholders on both sides).
- Messages shown with `alert()`, the carousel's automatic slide every 5 seconds, the frames in the middle of a fade.
- Scrolling, hover and focus styles, other browsers, the real json-server.
- A modal, a date picker, `$.getJSON`, `.serialize()`, a wrapped plugin and Pinia: the application has none of them.
