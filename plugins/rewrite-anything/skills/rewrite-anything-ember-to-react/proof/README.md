# Proof

The first application, the Ember API documentation viewer (ember-learn/ember-api-docs at e750dd04, Ember 6.7 with Ember Data 4.12),
pre-registered in [PREREG.md](PREREG.md), to be ported to React 19 in [examples/api-docs/port](../examples/api-docs/).

Status: experimental, pre-registered, not ported yet. The proof ledger decides the status.

## Result

No result yet. The noise floor of the original, measured before the port on a hosted runner (run 50430322226, the original in both
slots): 0 px in all 50 results.

## Not covered

- Hover and focus styles, scrolling and the scroll-to-top button, the header's navigation dropdowns, the search results (Algolia,
  offline), the address hash and anchor scrolling, the document title and `<head>` tags, analytics, FastBoot and prember output,
  link targets, the address bar, the live api.emberjs.com data and other versions, Ember Data writes, other browsers, dark mode.
