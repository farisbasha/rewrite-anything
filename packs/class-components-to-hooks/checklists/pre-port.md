---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/class-components-to-hooks/examples/conduit/build-original.sh
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 The locked React version has hooks (16.8 or later); if not, bump only `react` and `react-dom` first and prove that alone (`structure.06`).
- pre-port.05 List every class: `grep -rnE "class \w+ extends (React\.)?(Pure)?Component|extends [A-Z]\w+ \{" src`; a class that extends another component needs `structure.02`.
- pre-port.06 List every lifecycle method per class and note what each one reacts to: once at mount, one prop, or every parent render (`lifecycle.05`, `lifecycle.07`).
- pre-port.07 Mark the classes that must stay classes: error boundaries, `getSnapshotBeforeUpdate` (`docs.04`, `docs.05`).
- pre-port.08 Keep the store, router and build versions of the lockfile; this pair changes how components are written, nothing else.
