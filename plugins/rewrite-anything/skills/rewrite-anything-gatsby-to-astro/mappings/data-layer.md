---
when: phase=port|fix, mode=app
level: must
check: review
evidence: https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("Remove all references to GraphQL queries, and instead use import.meta.glob() to access data from your local files"); https://docs.astro.build/en/guides/content-collections/ ("This loader requires a `pattern` of entry files to match"); https://docs.astro.build/en/guides/upgrade-to/v6/ ("Astro 6.0 removes `Astro.glob()` entirely"); packs/gatsby-to-nextjs/mappings/data-layer.md (data.02, data.03, data.06, from that pack's hosted runs on the same original)
---
# Gatsby's data layer in Astro

Gatsby builds one GraphQL data layer from source plugins and lets pages query it. Astro has no GraphQL by default: read the same
content files with a content collection (or `import.meta.glob`) at build time and pass plain values to the components.

| id | Gatsby | Astro | Why |
|---|---|---|---|
| data.01 | `gatsby-source-filesystem` + `gatsby-transformer-remark`, then `allMarkdownRemark` page queries | A collection in `src/content.config.ts` with the `glob({ pattern, base })` loader over the same folder; `getCollection(name, filter)` in the page's frontmatter or `getStaticPaths` | The same files stay the source; the filter callback replaces the query's `filter`. |
| data.02 | `useStaticQuery` / `StaticQuery` for `siteMetadata` | Import the config (`content/config.json`) in the `.astro` file and pass the values to components as props | A static query inside a component has no Astro counterpart; an island gets only the props it is given. |
| data.03 | `Astro.glob()` in older Astro guides and examples | `import.meta.glob()` or a collection | Astro 6 removed `Astro.glob()`; code copied from an old guide does not build on Astro 7. |
| data.04 | `sort: { frontmatter: { date: DESC } }` with two equal dates: order follows when parallel file reads finish, and changes between builds | Sort stably over the files in path order; build the original with `UV_THREADPOOL_SIZE=1` (`pre-port.06`) | The original disagrees with itself otherwise (gatsby-to-nextjs/data.02). |
| data.05 | A field the query asks for and the file lacks is `null`, so a destructuring default does not apply | Keep `null`/`undefined` where the original's template saw `null` | lumen's pages have no description; the original writes the meta without `content` (gatsby-to-nextjs/data.03). |
| data.06 | Dates formatted with `toLocaleDateString` at build time use the build machine's time zone | Build with `TZ=UTC`, as the hosted original builds | A machine in another zone writes every date a day off (gatsby-to-nextjs/data.06). |
| data.07 | `onCreateNode` adds fields (`slug`, `categorySlug`, `tagSlugs`) | Compute them in one module both `getStaticPaths` and the components import | Two places that compute a slug drift apart; links and routes must agree. |
