# Proof

One site, the Testing Library docs (Docusaurus 2.0.1, `testing-library/testing-library-docs` at `1f73e6ed`, MIT), moved to
Astro 7.5.3 with Starlight 0.43.4. Pre-registered in [PREREG.md](PREREG.md), with five dated amendments: every address by the
content proof ([examples/api-docusaurus-to-starlight](../../../examples/api-docusaurus-to-starlight)), and 19 states on a phone and
a desktop by the web proof ([examples/testing-library-docs](../examples/testing-library-docs)).

Status: experimental. The ledger sets it (`rwa ledger show docusaurus-to-starlight`); this file never does. The ledger entry from
`main` is `docusaurus-to-starlight/2026-12-23-51423747672` (content proof, run
[51423747672](https://github.com/farisbasha/rewrite-anything/actions/runs/51423747672), 201 of 207, `failOn: any`, so red on
the six known differences).

## Content proof (hosted run [51408751888](https://github.com/farisbasha/rewrite-anything/actions/runs/51408751888), 24 Dec 2026: 201 of 207)

Branch `starlight/port`, `api-proof.yml`. The 207 addresses that the original's build answers (`urls.json`), asked of both builds
served by the same static host. An HTML page is compared through its facts (`page-facts.mjs`: title, headings with ids, links
with targets, code with language and title, admonition labels, tabs and the first selected, iframes, the sidebar as it loads,
text); XML is compared whole and files by hash. Noise floor: 0 of 207 (the original against itself, 2 runs). No waiver, no ignore rule.
The report in [results/](results) is the ledger run from `main`,
[51423747672](https://github.com/farisbasha/rewrite-anything/actions/runs/51423747672) (`ab9993f`, the same port tree, the same
201 of 207 and the same six findings; `rwa report validate`: valid).

| | Addresses |
|---|---|
| Same status, type and facts | 201 |
| Differ (6 medium findings) | 6 |
| Noise floor (original against itself) | 0 |

The six are Starlight or its Markdown pipeline by design, each with its evidence in
[mappings/known-differences.md](../mappings/known-differences.md):

- `/`, `/blog` and `/blog/archive`: Starlight draws the page title as an `<h1>` in the page (`known.01`). `/blog/archive` also
  listed its years in the other order, a port mistake found for #1177 and fixed (PORT-LOG entry 23, `blog.05`; branch run
  [51772379626](https://github.com/farisbasha/rewrite-anything/actions/runs/51772379626): 201 of 207, the same six findings).
- `/docs/nightwatch-testing-library/intro`: Expressive Code drops a code block's trailing blank lines (`known.03`).
- `/docs/testcafe-testing-library/intro`: MDX 1 reads `get[All]By*, query[All]By*` as emphasis and CommonMark does not (`known.04`).
- `/search`: no Algolia logo link (`known.05`).

How it got there: first run [51399594880](https://github.com/farisbasha/rewrite-anything/actions/runs/51399594880), 81 of 207
(the site footer read as page content, Expressive Code titles, diff markers and tabs, the admonition aliases, Docusaurus's link
order, the blog sidebar, reading time); run [51402931578](https://github.com/farisbasha/rewrite-anything/actions/runs/51402931578),
200 of 207, where the seventh was the JSON Feed, whose post HTML reached the normaliser as parsed JSON and was not reduced to
facts as amendment 1 says (fixed in `page-facts.mjs`). Each step is in [PORT-LOG.md](PORT-LOG.md), entries 17 to 21.

Planted defects ([DEFECTS.md](DEFECTS.md), run [51412924055](https://github.com/farisbasha/rewrite-anything/actions/runs/51412924055)):
**10 of 12 caught**. The 2 missed are the 2 the pre-registration expected to miss: a tab default that changes no page on this
site, and a colour-mode choice that only a browser keeps.

## Web proof (hosted runs [51400021798](https://github.com/farisbasha/rewrite-anything/actions/runs/51400021798) and [51416809785](https://github.com/farisbasha/rewrite-anything/actions/runs/51416809785): no report)

Both runs captured all 38 states on both sides, with the flow of amendment 3. The second run is on the final port
(`d772589`, the port tree of the PR). In both, the phone was judged: structure 0 of 19 and pixels 0 of 19 (budget 0 px, the
original's noise floor). Both judge jobs were then cancelled by the 45-minute timeout while they compared the desktop pixels. Every state differs over most of the screen, and one pixel comparison of this pair takes 16 to 32 s
([#1080](https://github.com/farisbasha/rewrite-anything/issues/1080)). So there is no web proof report.

The failures are the look, as [PREREG.md](PREREG.md) predicted: Starlight's header, sidebar, "On this page", asides, tabs and
code frames in place of Infima's (`known.02`). The port keeps Starlight's look on purpose and carries over the behaviours
(`theme.*`, `nav.*`, `sidebar.*`). The scout run of the same flow, the original against itself
([51389613367](https://github.com/farisbasha/rewrite-anything/actions/runs/51389613367)), passed 38 of 38.

## Not covered

- The look: the port is Starlight's theme, not Infima's. The web proof fails on every state by design, and no web report was
  written (#1080).
- What happens after the first paint is not checked by the content proof: the search dialog, tab switching, the colour-mode
  toggle and the stored choice. The web flow captures them, but it has no judged result.
- Pagefind search results against Algolia's: a different service, not compared.
- Versioned docs, translations, swizzled components and partials: this site has none (`mappings/not-exercised.md`).
- Docusaurus 3 (MDX 2/3): the sample is Docusaurus 2.0.1. The detector knows both versions, but only 2.0.1 was proven.
- The planted defects of the web flow were not judged (#1080).
