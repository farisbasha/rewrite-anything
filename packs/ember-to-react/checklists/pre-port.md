---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/ember-to-react/proof/PREREG.md
---
# Before the port

- pre-port.01 List every route of `app/router.js` with its path, its hooks (`model`, `beforeModel`, `afterModel`, `redirect`) and every branch of them (found, missing, redirected, thrown).
- pre-port.02 List every model, the adapter's address rules and the serializer's normalisation, and every service with its tracked fields and who writes them.
- pre-port.03 List every helper (the application's and the addons') and every addon component a template uses, with the addon's version from the lockfile.
- pre-port.04 Build the original from its lockfile with no network during the build: turn off prerendering (prember, FastBoot) when it fetches a live site.
- pre-port.05 Serve the same data files to both sides from the built folders, or one offline mock; never a live API.
- pre-port.06 Write a flow state per route branch, per query parameter and per toggle; open the phone layout (collapsed sidebars) in the flow; use the keyboard for controls that open on `mousedown`.
- pre-port.07 Capture the original twice at a phone and a desktop size with `--console` and open every capture before writing the state list.
