# Proof

One application, the lumen blog starter (Gatsby 5.14.6) at `e112818`, moved to Astro as a static site. Pre-registered in
[PREREG.md](PREREG.md): the pages by the web proof ([examples/lumen](../examples/lumen)).

Status: experimental until the ledger runs on `main` (`rwa ledger show gatsby-to-astro`).

## Result

None yet: the port is written after the pre-registration is merged.

## Not covered

- Every address that is not a page (feed, sitemaps, manifest, icons, image files): no API proof in this first application.
- MDX, `GATSBY_` environment variables and client-only routes: the sample has none.
- Pages without JavaScript, dark mode from the system setting, scrolling, hover, focus, animations.
- Code highlighting and responsive iframes (configured, no content uses them); tag and category pages beyond one page.
- Other browsers, performance, the amount of JavaScript shipped, the development server.
