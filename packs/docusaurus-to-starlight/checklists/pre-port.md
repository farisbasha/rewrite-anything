---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: examples/testing-library-docs/build-original.sh
---
# Before the port

- pre-port.01 The original builds on this machine with its own lockfile (`npm ci`, then `docusaurus build`), and the built site is
  served as static files. Docusaurus 2.0.1 builds on Node 22 (scout run 51389613367).
- pre-port.02 Clone the original with its history (`git clone --filter=blob:none`, not `--depth 1`): Docusaurus's "Last updated"
  dates and authors come from `git log` of each file, and the port needs the same (`pages.04`).
- pre-port.03 List every doc's address from its folder, `id` and `slug` (`addresses.01`, `addresses.02`), and every file name with
  a capital letter (`addresses.03`). Save the list: it is the check that no link breaks.
- pre-port.04 List what needs MDX in the port: pages with `<Tabs>`, `npm2yarn` blocks, imports or JSX. Every other page can be
  plain Markdown (`mdx.01`).
- pre-port.05 Grep the admonition types and titles (`^\s*:::`), the `.md`/`.mdx` links in all three forms (`links.01` to
  `links.03`), the sidebars and their categories (`sidebar.*`) and the React pages in `src/pages`.
- pre-port.06 Capture the original twice before porting (noise floor). Live widgets (a GitHub star count, a date) differ between
  two captures of the original; name them in the pre-registration before the port is captured.
