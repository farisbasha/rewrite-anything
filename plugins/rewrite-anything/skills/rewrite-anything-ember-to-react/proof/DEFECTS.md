# Planted defects: ember-to-react (Ember API Docs, Ember 6.7 to React 19)

The nineteen defects of [PREREG.md](PREREG.md), written before the port, each planted alone in a fresh copy of the finished port by
[examples/api-docs/mutants.sh](../examples/api-docs/mutants.sh), built like the port (`copy-fonts`, `fetch-assets`, `tsc`,
`vite build`, then the proof's data added as `build-port.sh` does), captured with the proof's own flow steps at desktop size
(1280 x 900) and judged against the original captured twice: **structure**, **pixel** with the default thresholds (`--tolerant`),
**strict pixel** (budget = the noise floor of the original) and the **console** check. "Caught" = at least one check fails a state.
No defect, threshold or tolerance was changed after a result. A control row comes first: the port unchanged, built and judged the same
way over the twelve states the defects touch, passes all four checks, so a "caught" is the defect and not the build: control
`control-unchanged` gave pass, pass, pass, pass.

| Id | Defect | Where | States | Structure | Pixel | Strict pixel | Console | Result | Why missed |
|---|---|---|---|---|---|---|---|---|---|
| release-oldest | `release` resolves to the oldest version (`getLastVersion` takes the first after sorting) | lib/versions.ts: `getLastVersion` | home | fail | fail | fail | pass | caught |  |
| computed-in-toc | the table of contents no longer leaves out `@ember/object/computed` | Sidebar: TableOfContents | home | fail | fail | fail | pass | caught |  |
| private-classes-shown | the table of contents shows private classes and packages without the toggle | Sidebar: `VersionSidebar` | home | fail | fail | fail | pass | caught |  |
| members-unsorted | members keep the document's order instead of being sorted by name | ClassPage: `filterItems` | class | fail | fail | fail | pass | caught |  |
| inherited-not-default | the default filter (`show` absent) leaves out inherited members | router: class loader | class | fail | fail | fail | pass | caught |  |
| show-param-ignored | the `show` query parameter is not read | router: class loader | class-show-all | fail | fail | fail | pass | caught |  |
| since-dropped | the "Since" attribute of a class is not rendered | ClassPage | class | fail | fail | fail | pass | caught |  |
| markdown-as-text | descriptions are rendered as Markdown source text | Markdown: `MarkdownToHtml` | class | fail | fail | fail | pass | caught |  |
| code-not-highlighted | code blocks are converted without the Shiki sub-parser | lib/markdown.ts | class-templates-helpers | fail | fail | fail | pass | caught |  |
| import-example-missing | the RFC 176 lookup always answers "no mapping": no import example | services: `hasClassMapping` | class | fail | fail | fail | pass | caught |  |
| access-label-dropped | the access label next to a private class name is not rendered | ClassPage: title | class-private-empty | fail | fail | fail | pass | caught |  |
| submodules-dropped | a package page leaves out its submodules | Pages: `ModulePage` | module | fail | fail | fail | pass | caught |  |
| all-functions-always | a package page lists `allstaticfunctions` without the private toggle | Pages: `ModulePage` | module-functions | fail | fail | fail | pass | caught |  |
| version-switch-index | choosing another version always goes to that version's index | Sidebar: `findEndingRoute` | version-switch | fail | fail | fail | pass | caught |  |
| missing-version-generic | a class missing in the chosen version shows the generic 404 | router: class loader | version-switch-missing | fail | fail | fail | pass | caught |  |
| overview-redirect-dropped | the Ember Data release shows the landing page instead of the overview package | router: project-version loader | ember-data | fail | fail | fail | pass | caught |  |
| legacy-mapping-ignored | an old `.html` class address goes to the release index | router: legacy class loader | legacy-class | fail | fail | fail | pass | caught |  |
| catch-all-home | an unknown address shows the landing page instead of the not-found page | router: catch-all route | not-found | fail | fail | fail | pass | caught |  |
| github-tag-suffix | the GitHub links of Ember 6 drop the `-ember-source` suffix of the tag | lib/github.ts | class | pass | pass | pass | pass | missed | link targets (`href`) are not compared: the text, the layout and the pixels of the link are the same; pre-registered as expected to be missed |

How it ran: [web-mutants.yml run 50664028964](https://github.com/farisbasha/rewrite-anything/actions/runs/50664028964) on the branch
`ember-react/port` (commit of the port pull request), GitHub-hosted ubuntu, the Chrome of the image, 20 December 2026; the table is
[results/mutants.tsv](results/mutants.tsv). **18 of 19 caught**; the one miss was pre-registered as expected (link targets are not
compared). The console check caught none: no planted defect throws or logs.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 19 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51356433017](https://github.com/farisbasha/rewrite-anything/actions/runs/51356433017) (23 December 2026, UTC).

**Unchanged: 18 of 19 caught, 1 missed, 0 already failing in control, 0 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
