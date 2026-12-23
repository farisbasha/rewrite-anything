# Planted defects: docusaurus-to-starlight

Twelve realistic porting mistakes (pre-registered in `packs/docusaurus-to-starlight/proof/PREREG.md`), planted one at a time in a copy of `port/`, the port rebuilt and restarted, the proof run
against the original, and the result recorded (runner: [scripts/api-proof/mutants.mjs](../../scripts/api-proof/mutants.mjs), table:
[rig/mutants.json](rig/mutants.json), raw result: [results/mutants.json](results/mutants.json)). "Caught" = the proof
reports at least one finding (not waived, not noise, not a cascade). The table was committed before the first run. No threshold or tolerance was changed after a result was seen. One patch was:
the first run ([51408807886](https://github.com/farisbasha/rewrite-anything/actions/runs/51408807886)) could not build the
`heading-ids-changed` copy (Astro 7 has no `markdown.rehypePlugins` without the `unified` processor). The same defect is now
planted as a Sätteri plugin, and the other eleven results of that run match this one. The reasons for a miss were written after the run and are in the `missReason` field.

A control run comes first: the untouched port, same arguments. It reported 6 finding(s), NOT clean: each defect below counts as caught only through finding ids the control run does not have; one whose findings are all in the control run too is "already failing in control", not evidence and not caught.

| Id | Defect | File | Result | What the proof reported, or why it missed |
|---|---|---|---|---|
| admonition-type-lost | The converter writes every caution as a note (default title). | scripts/convert.mjs | caught | 2 finding(s): GET /docs/svelte-testing-library/api: body text differs ("document title: API \| Testing Library title: API link: @test..." vs "document title: API \| Testing Library title: API link: @test...") |
| admonition-title-lost | A custom admonition title is dropped (`:::caution End of life` becomes `:::caution`). | scripts/convert.mjs | caught | 3 finding(s): GET /docs/queries/byrole: body text differs ("document title: ByRole \| Testing Library title: ByRole text:..." vs "document title: ByRole \| Testing Library title: ByRole text:...") |
| sidebar-order-changed | The first two entries of Getting Started are swapped. | scripts/convert.mjs | caught | 3 finding(s): GET /docs: body text differs ("document title: Introduction \| Testing Library title: Introd..." vs "document title: Introduction \| Testing Library title: Introd...") |
| sidebar-collapsed-lost | Core API is drawn open. | scripts/convert.mjs | caught | 75 finding(s): GET /docs: body text differs ("document title: Introduction \| Testing Library title: Introd..." vs "document title: Introduction \| Testing Library title: Introd...") |
| heading-ids-changed | Heading ids written by another slugger (non-alphanumerics become underscores), a Sätteri hast plugin that runs before Astro's own heading ids. | astro.config.mjs | caught | 66 finding(s): GET /blog/2019/04/25/new-org: body text differs ("document title: Testing Library Updates: new release, github..." vs "document title: Testing Library Updates: new release, github...") |
| broken-internal-link | `.mdx` links are resolved from the file's folder only, not from the docs root. | scripts/convert.mjs | caught | 42 finding(s): GET /docs/angular-testing-library/api: body text differs ("document title: API \| Testing Library title: API text: Angul..." vs "document title: API \| Testing Library title: API text: Angul...") |
| code-language-lost | The language of every code block is dropped. | scripts/convert.mjs | caught | 96 finding(s): GET /docs/angular-testing-library/api: body text differs ("document title: API \| Testing Library title: API text: Angul..." vs "document title: API \| Testing Library title: API text: Angul...") |
| tab-default-changed | `defaultValue` is ignored (the first tab is chosen, no warning). | scripts/convert.mjs | already failing in control | not evidence: its 6 finding(s) are all in the control run too; Every defaultValue of this site is its first tab, so ignoring it changes no page (pre-registered as expected missed). |
| address-case-lost | File names are lower-cased in the addresses. | scripts/convert.mjs | caught | 2 finding(s): GET /docs/example-findByText returns 404 on starlight; docusaurus returns 200 |
| id-address-lost | The `id` front matter is ignored for the address (the file name is the address). | scripts/convert.mjs | caught | 49 finding(s): GET /docs/example-react-formik returns 404 on starlight; docusaurus returns 200 |
| theme-not-kept | The colour-mode toggle does not store the choice. | src/components/ThemeToggle.astro | already failing in control | not evidence: its 6 finding(s) are all in the control run too; The content proof reads the HTML each address sends; the stored colour choice only shows in a browser (pre-registered as expected missed; the web proof's dark-kept state is the check). |
| not-found-default | The site's 404 page is replaced by Starlight's own. | package.json | caught | 2 finding(s): GET /docs/no-such-page: body text differs ("document title: 404 \| Testing Library title: 404 text: Page ..." vs "document title: Page Not Found \| Testing Library title: Page...") |

**10 of 12 caught.** 2 of the others fail only where the control run fails too (already failing in control): not evidence, not caught.

How it ran: [hosted run](https://github.com/farisbasha/rewrite-anything/actions/runs/51412924055), `api-mutants.yml` on a GitHub-hosted ubuntu runner with Docker, `rwa prove api --no-probes --noise-runs 0`.
Reproduce: `scripts/api-proof/mutants.mjs examples/api-docusaurus-to-starlight` (Linux with Docker).
