# Planted defects

The twelve defects pre-registered in `PREREG.md` ("Planted defects"), each planted alone in a copy of the port, the copy
built and the content proof run on it against the original (all 207 addresses). The patches are the table
`examples/api-docusaurus-to-starlight/rig/mutants.json`; the full results, with every finding, are in
`examples/api-docusaurus-to-starlight/DEFECTS.md` and `examples/api-docusaurus-to-starlight/results/mutants.json`.

A control run (the untouched port) goes first. It has 6 findings, the six addresses in `mappings/known-differences.md`, so
a defect counts as caught only through findings the control run does not have.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| admonition-type-lost | Every `:::caution` written as a note with the default title | `scripts/convert.mjs` | the label on every page with a caution | caught | |
| admonition-title-lost | A custom title dropped (`:::caution End of life` becomes `:::caution`) | `scripts/convert.mjs` | the label | caught | |
| sidebar-order-changed | The first two entries of Getting Started swapped | `scripts/convert.mjs` | the sidebar of every `docs` page | caught | |
| sidebar-collapsed-lost | Core API drawn open | `scripts/convert.mjs` | "starts open" of that group | caught | |
| heading-ids-changed | Heading ids from another slugger (a Sätteri hast plugin before Astro's ids) | `astro.config.mjs` | the ids, and every link to them | caught | |
| broken-internal-link | `.mdx` links resolved from the file's folder only, not from the docs root | `scripts/convert.mjs` | the link targets | caught | |
| code-language-lost | The language of every code block dropped | `scripts/convert.mjs` | the code facts | caught | |
| tab-default-changed | `defaultValue` ignored (the first tab is chosen) | `scripts/convert.mjs` | none: every `defaultValue` of this site is its first tab | missed | Expected (pre-registered): every `defaultValue` in this site names the first tab, so ignoring it changes no page. The only findings are the control run's own six. |
| address-case-lost | File names lower-cased in the addresses | `scripts/convert.mjs` | `/docs/example-findByText` a 404 | caught | |
| id-address-lost | The `id` front matter ignored (the file name is the address) | `scripts/convert.mjs` | `/docs/using-fake-timers` and others a 404 | caught | |
| theme-not-kept | The colour-mode toggle does not store the choice | `src/components/ThemeToggle.astro` | none in the content proof | missed | Expected (pre-registered): the content proof reads the HTML each address sends, and the stored choice only matters on the next page load in a browser. The web proof's `dark-kept` state is the check for it, and the web defects run did not finish (below). |
| not-found-default | The site's 404 page replaced by Starlight's own | `package.json` | the 404 body | caught | |

**10 of 12 caught.** The 2 missed are the 2 the pre-registration expected to miss. Counts and the first finding of each
defect: `examples/api-docusaurus-to-starlight/DEFECTS.md`.

How it ran: hosted run [51412924055](https://github.com/farisbasha/rewrite-anything/actions/runs/51412924055),
`api-mutants.yml` with `pair=api-docusaurus-to-starlight` on branch `starlight/port`, 24 December 2026
(`node scripts/api-proof/mutants.mjs examples/api-docusaurus-to-starlight`, i.e. `rwa prove api --no-probes --noise-runs 0`
per defect). The run exits non-zero by design because its control run has findings.

An earlier run on the same table, [51408807886](https://github.com/farisbasha/rewrite-anything/actions/runs/51408807886),
could not plant `heading-ids-changed` (the copy did not build: Astro 7 needs a Sätteri plugin, not a rehype one; PORT-LOG 21).
Its other eleven results match the ones above. Only the patch changed, not the defect or what it was expected to cause.

The web version of these defects (`mutants.sh`, workflow `web-mutants.yml`) was started twice and cancelled both times:
[51405558863](https://github.com/farisbasha/rewrite-anything/actions/runs/51405558863) was cancelled to plant the new heading
patch, and [51412998360](https://github.com/farisbasha/rewrite-anything/actions/runs/51412998360) was cancelled because one
web judge of this pair takes longer than the 45-minute judge timeout
([#1080](https://github.com/farisbasha/rewrite-anything/issues/1080)), and the run would judge 13 copies.
