# Licences of the proof material

- The Ember original (fetched at build time, not copied): https://github.com/ember-learn/ember-api-docs, MIT, (c) 2016 Ember
  Learning Team and contributors (`LICENSE`), pinned at commit e750dd04e0eea7641010a38b5ec0977447206228. Its dependencies, installed
  from its own lockfile at build time, keep their licences (`ember-styleguide`, `ember-power-select`, `ember-basic-dropdown`,
  `ember-cli-showdown`, `ember-showdown-shiki`: MIT; `shiki`: MIT; `showdown`: MIT).
- `api-docs/data/`: written for this pack (`make.mjs` and the 71 JSON files it writes). The descriptions are invented for this
  proof; the names of Ember's classes, packages and methods are used as facts. Nothing is copied from ember-learn/ember-api-docs-data
  (no licence file). MIT, like the repository.
- Copied into the port, unchanged (the original's own look, `addon.01`): `api-docs/port/public/assets/vendor.css` and `app.css`, the two
  stylesheets the original's production build emits at the pin (normalize.css 8.0.1, MIT, (c) Nicolas Gallagher and Jonathan Neal;
  ember-styleguide 11.3.1, MIT; ember-basic-dropdown 8.11.0 and ember-power-select 8.12.1, MIT, (c) Miguel Camba; the application's
  `app/assets/styles.css`, MIT; ember-showdown-shiki 1.2.1's `shiki.css`, MIT).
- `api-docs/port/src/vendor/glimmer-handlebars-grammar.js`: from ember-showdown-shiki 1.2.1, MIT, (c) 2024 its contributors, unchanged.
- Not stored, fetched by the port's build and checked against their hashes (`api-docs/port/scripts/fetch-assets.mjs`): the Ember
  logo and the footer's social and sponsor icons (ember-styleguide 11.3.1 npm tarball), the not-found picture and the favicon (the
  original at its pin). These are trademarks and artwork of their owners. The Inter fonts come from the npm package `inter-ui` 3.15.0
  (SIL Open Font License 1.1) at build time.
- `api-docs/port/src/`: a port of the original written for this pack, derived from it, so MIT with the same notice: (c) 2016 Ember
  Learning Team and contributors, (c) 2026 rewrite-anything contributors.
