---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: https://github.com/react-boilerplate/react-boilerplate-cra-template/tree/535c85448e4fba15a3099dcd079fabf554050329/src
---
# Before the port

- pre-port.01 The original builds and runs on this machine with its own lockfile and toolchain.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same mock data is available to both sides.
- pre-port.04 List every file that imports `styled-components` (or `styled-components/macro`) and what each uses: `styled.x`, `styled(X)`, `css`, `keyframes`, `createGlobalStyle`, `ThemeProvider`, `useTheme`, `withTheme`, `.attrs`, `as`, component selectors, transient props.
- pre-port.05 Write down the theme objects, every key and value, and where the chosen theme lives (state, storage, system preference).
- pre-port.06 Write down the global CSS the original loads besides styled-components (a reset, a font stylesheet) and in which order (`cascade.01`, `cascade.02`).
- pre-port.07 Write the flow with one state per theme and per prop value that changes a style (a checked radio, a `small` indicator, an error text), not only one per route.
