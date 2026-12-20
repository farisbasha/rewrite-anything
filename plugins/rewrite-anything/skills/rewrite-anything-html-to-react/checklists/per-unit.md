---
when: phase=port|fix, mode=web
level: should
check: review
evidence: packs/html-to-react/mappings/README.md
---
# Per page

- per-unit.01 Convert the page's markup between the header and the footer element by element (`layout.02`); keep every class, `data-*` and `aria-*` attribute.
- per-unit.02 Port only the behaviours the page's own script tags give it (`state.02`), each as state or an effect (`scripts-to-state.md`).
- per-unit.03 Rewrite every relative link and image path of the file to the absolute address it resolved to (`route.02`, `asset.02`).
- per-unit.04 Capture the page with the flow and compare it before moving to the next page; fix one cause per run.
- per-unit.05 Name the rule ids you used in the port log entry of the page.
