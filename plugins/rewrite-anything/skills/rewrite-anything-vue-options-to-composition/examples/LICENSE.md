# Licences of the proof material

- The Options API original (fetched at build time, not copied): https://github.com/bastienwirtz/homer, Apache-2.0, `LICENSE` at the
  pinned commit d63fb61a15cd9b779bb53023138147ee187fc59f (tag v26.12.3). Its demo data (`dummy-data/`) is part of that repository and
  is copied into the built folder at build time, never stored here.
- `homer/build-original.sh` and `homer/flow.json`: written for this pack. MIT, like the repository.
- `homer/port/`: modified copies of Homer's `src/App.vue`, `src/components/**/*.vue` (script blocks rewritten for the Composition API,
  templates and styles unchanged) and two composables derived from Homer's `src/mixins/service.js` and `src/mixins/theme.js`.
  Apache-2.0, like the original; `homer/port/README.md` says what changed.
- `homer/build-port.sh`, `homer/gate.sh`, `homer/mutants.sh`, `homer/web-proof.json`, `homer/port/MAPPING.md`: written for this
  pack. MIT, like the repository.
