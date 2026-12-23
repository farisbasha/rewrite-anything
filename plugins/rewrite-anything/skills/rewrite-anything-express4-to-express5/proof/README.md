# Proof

Pre-registered in [PREREG.md](PREREG.md): node-express-boilerplate (MIT, pinned at 179ae84e), Express 4.17.1 upgraded in place
to Express 5.3.0, 94 requests with generated probes and the access matrix against a MongoDB per side. The proof folder is
[examples/api-express4-to-express5](../../../examples/api-express4-to-express5/).

The pack's status comes from the proof ledger (`rwa ledger show express4-to-express5`), written only by the hosted run on `main`.

## Result

No run of a port yet. The two scouts are in PREREG ("Amendments").

## Not covered

- Views and templates (`res.render`), static files and dotfiles, cookies and sessions, `res.redirect('back')`, `req.host`,
  uploads, streaming, websockets: the application has none of them.
- `app.del`, `req.param()` and `res.send(status)` in the original: the application uses none of them; they are planted defects only.
- Production mode (`NODE_ENV=production` hides some error texts), rate limiting (on in production only), concurrency, performance.
- Other Express 4 versions than 4.17.1 and other Node versions than 22.
