---
when: phase=port|fix, mode=app
level: must
check: review
evidence: https://docs.astro.build/en/guides/client-side-scripts/ ("Processed scripts become `type=\"module\"` automatically"); https://docs.astro.build/en/guides/routing/ ("a dynamic route must export a `getStaticPaths()` that returns an array of objects with a `params` property"); https://docs.astro.build/en/reference/configuration-reference/ (trailingSlash: "Trailing slashes on prerendered pages are handled by the hosting platform"; build.format 'directory'); https://docs.astro.build/en/basics/astro-pages/ ("This will build to a `404.html` page"); https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("Astro does not use any special component for links"; "Astro uses neither <Helmet> nor <Header> but instead creates <head> directly"); https://docs.astro.build/en/guides/environment-variables/ ("only environment variables prefixed with `PUBLIC_` are available in client-side code")
---
# Pages, routes, head and the browser APIs

| id | Gatsby | Astro | Why |
|---|---|---|---|
| pages.01 | `createPages` in `gatsby-node` calls `createPage({ path, component, context })` | One `src/pages/[...path].astro` (or one route per template) whose `getStaticPaths` returns the same table: `params` = the path, `props` = the context | One place decides which pages exist, as `createPages` did. |
| pages.02 | Pagination paths written by hand in `createPages` (lumen: page 2 is `/page/1`) | Write the same paths in `getStaticPaths`; use `paginate()` only when its addresses equal the original's | `paginate()` numbers pages its own way; old addresses would move. |
| pages.03 | Gatsby 5 writes `<path>/index.html` and `Link` hrefs end in `/` | Keep `build.format: 'directory'` (the default) and write every internal `href` with the slash; `trailingSlash` only changes the dev server and on-demand pages | On a static build the host decides; the links themselves must carry the slash. |
| pages.04 | `import { Link } from "gatsby"` | A plain `<a href>`; a component that marks the current page compares `Astro.url.pathname` with its `href` | No link component exists; `activeClassName` and `aria-current="page"` must be written by hand. |
| pages.05 | `src/pages/404.tsx` | `src/pages/404.astro`, built to `404.html`; the host serves it with status 404 | Without it the host's default 404 page is shown. |
| pages.06 | A template's `Head` export or `react-helmet` | `<title>` and `<meta>` written in the layout's `<head>`, filled from props | Helmet does not run in an Astro page; tags rendered in the body stay in the body. |
| pages.07 | `gatsby-ssr` `onRenderBody`: `setHtmlAttributes`, `setPreBodyComponents`, `setHeadComponents` | The same attributes and elements in the layout; an inline theme script as `<script is:inline>` at the same place | Astro turns a plain `<script>` into a bundled `type="module"` script; `is:inline` is "rendered into the HTML exactly as written", so the theme is set before the first paint. |
| pages.08 | `gatsby-browser` `onRouteUpdate`, `onClientEntry` | A `<script>` in the layout (runs once per page load) | Without a client router every navigation is a full load, so "on route update" is "on load". |
| pages.09 | `process.env.GATSBY_*` read in browser code | `import.meta.env.PUBLIC_*`; rename the variables in the build environment too | Only `PUBLIC_` variables reach client code in Astro; a `GATSBY_` name is `undefined` there. |
