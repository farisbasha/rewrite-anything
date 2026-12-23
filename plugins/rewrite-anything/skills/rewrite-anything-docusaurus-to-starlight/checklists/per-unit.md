---
when: phase=port|fix, mode=web
level: should
check: review
evidence: examples/testing-library-docs/port/scripts/convert.mjs
---
# Per unit

- per-unit.01 Convert the content with a script, never by hand: the content folder stays the original's, so a re-run after an
  upstream change gives the same port. The sample's converter is `examples/testing-library-docs/port/scripts/convert.mjs`.
- per-unit.02 After each change, build and check the built site: every address of the original's build exists in the port's
  (same case), and no built page links to a `.md`/`.mdx` file or to an address that does not exist.
- per-unit.03 For each page with tabs, check the tab labels, their order and the synced groups against the original.
- per-unit.04 For each admonition, check the label a reader sees (`admonitions.01`) and its title (`admonitions.02`).
- per-unit.05 For each sidebar, check the order, the labels and which groups start open (`sidebar.*`) on a page inside it.
- per-unit.06 Port each React page into `StarlightPage` with its own markup and class names (`pages.01`); fix one cause per run.
- per-unit.07 Note every rule you used in `MAPPING.md`.
- per-unit.08 Delete `.astro/` and `node_modules/.astro/` before a build that checks a Markdown or Expressive Code setting: Astro's
  content layer keeps the rendered Markdown of the last build and serves it again (PORT-LOG 19).
