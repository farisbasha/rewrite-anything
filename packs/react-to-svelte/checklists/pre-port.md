---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/react-to-svelte/proof/PREREG.md
---
# Before the port

- pre-port.01 List every `<Route>` with its path, its element, its children and its index route, and every place that calls `navigate`, reads `useParams` or reads `useLocation().state`.
- pre-port.02 List every context (its value, who writes it, where its provider sits) and every `useEffect` with its dependency list and what it fetches or redirects.
- pre-port.03 List every React-only library with its version from the lockfile and the props the application passes it.
- pre-port.04 Build the original from its lockfile against an offline API; record every line of the original the build changes (the base URL of the API, nothing else).
- pre-port.05 Give the API a reset that runs before every capture run when the flow writes (sign-in, favourites, comments, forms).
- pre-port.06 Write a flow state per route branch, guard, form error and list update, signed out and signed in; tap controls by their text, click text-less controls by a selector both sides share.
- pre-port.07 Capture the original twice at a phone and a desktop size with `--console` and open every capture before writing the state list.
