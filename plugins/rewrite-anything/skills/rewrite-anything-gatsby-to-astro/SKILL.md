---
name: rewrite-anything-gatsby-to-astro
description: Port a Gatsby site (markdown blog, docs or marketing site) to a static Astro site one page template at a time, keep React only where a component is interactive, and check every page against the original with rwa. Use when asked to rewrite, migrate or port a Gatsby site (or some of its templates) to Astro.
---

# Gatsby to Astro

Port a Gatsby site to Astro (static output) template by template: the GraphQL data layer becomes content collections, `createPages`
becomes `getStaticPaths`, `Head` and Helmet become the layout's `<head>`, plugins become integrations, and the original's React
components are kept, rendered to HTML at build time, with a `client:` directive only on the ones that are interactive. Keep every
page address, its text and its look, and prove it with a web proof (pages in a browser). A template is done when its pages pass the
proof's structure, pixel and console checks.

## Guardrails

- Do not change the original. It is the reference, quirks included (a disabled link that points to `/`, a page 2 at `/page/1`).
- A template is done only when its pages pass the web proof. Never edit thresholds to make it pass.
- Keep a `MAPPING.md` next to the port: every original file (templates, `gatsby-node`, `gatsby-ssr`, `gatsby-browser`, every plugin),
  the new file, every rule used.
- Keep the content files as they are: the port reads the same markdown and images through a collection.
- Never read the original's built output from the port or its build: compute pages and addresses from the sources and the rules.
- Add a `client:` directive only where the original's component needs JavaScript after load (`islands.*`); everything else is HTML.

## Method

1. **Inventory.** List the templates of `createPages` and `src/pages/`, the GraphQL page and static queries, the `gatsby-node`,
   `gatsby-ssr` and `gatsby-browser` APIs, every plugin in `gatsby-config` with its options, and every `GATSBY_` variable
   (`checklists/pre-port.md`).
2. **Build the original once.** From its pinned commit with its own lockfile; build it twice and diff the output to find what changes
   between builds.
3. **Scaffold the Astro site.** `astro.config.mjs` with `site`, `@astrojs/react` and the integrations of `mappings/plugins.md`; a
   collection per content folder (`mappings/data-layer.md`); one layout that writes `<html>`, `<head>` and the `onRenderBody` parts.
4. **Port one template.** Read the template and everything it renders, write its route with `getStaticPaths`
   (`mappings/pages-and-routing.md`), render its components, decide static or island per component (`mappings/islands.md`), and
   map its images (`mappings/images.md`).
5. **Compare.** Run the web proof (`examples/lumen/gate.sh` shows the steps); fix the port, never the original.
6. **Report.** Keep the report and the port log with the port.

## Rules in this pack

Ids are short; the full id is `gatsby-to-astro/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (8) |
| [mappings/data-layer.md](mappings/data-layer.md) | port, fix | data | `data.*` (7) |
| [mappings/pages-and-routing.md](mappings/pages-and-routing.md) | port, fix | routing, head, browser APIs, env | `pages.*` (11) |
| [mappings/islands.md](mappings/islands.md) | port, fix | components | `islands.*` (7) |
| [mappings/images.md](mappings/images.md) | port, fix | images | `images.*` (7) |
| [mappings/plugins.md](mappings/plugins.md) | port, fix | sitemap, feed, mdx, manifest, styles | `plugins.*` (7) |
