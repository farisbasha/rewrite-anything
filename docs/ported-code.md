# What ported code looks like

A port made with rewrite-anything is ordinary code in the target framework. It is written to the target's own conventions,
the way a maintainer would write it. The proof compares behaviour;
it does not make the code trustworthy by itself. Review it like any other change.

## What to expect

- The target's normal structure: components, composables, routes, modules. Not a layer that imitates the original.
- Rules from the pack, each with a source. The Homer port's `MAPPING.md` lists which rule each file used.
- A port log: what the agent read, what surprised it, what it changed after a run and why.

## What to review

- Anything the proof did not run. Each report names its boundary; the hand-over says what was not covered.
- Code the original never exercised, such as error paths, rare roles and old browsers.
- Names, comments, dependencies and tests, as in any pull request.

## A real port to read

The Homer port (Vue 3 Options API to Composition API, 69 cards, verified):

- [the port](../packs/vue-options-to-composition/examples/homer/port): `src/` holds only the files that changed.
  [MAPPING.md](../packs/vue-options-to-composition/examples/homer/port/MAPPING.md) says which rule each file used.
  [useTheme.js](../packs/vue-options-to-composition/examples/homer/port/src/composables/useTheme.js) is a short place to start.
- [the port log](../packs/vue-options-to-composition/proof/PORT-LOG.md): the agent's notes while it worked.
- [the proof](../packs/vue-options-to-composition/proof/README.md): what was compared and the result.

Whether the move is worth making is a separate question; see [When not to migrate](../README.md#when-not-to-migrate).
