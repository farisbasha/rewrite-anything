---
when: phase=prove|signoff, mode=web
level: must
check: G18
evidence: proof/README.md
---
# Done when

- done-when.01 Every address of the original's build answers in the port, in the same case, and the internal links of the port
  reach a page and an existing heading id (per-unit.02).
- done-when.02 The web proof ran on both viewports, with a sidebar state, an admonition page, a tabs page, a followed link, a
  `#fragment` address, dark mode kept after a navigation and the 404 page, and its report is kept with the port.
- done-when.03 Every difference the proof shows is either fixed or explained in a known-differences list with the evidence that
  Starlight draws it by design (its header, sidebar, asides, tabs and fonts are not Docusaurus's).
- done-when.04 You wrote down what the check does not cover (search results, feeds, the live star count) and tested that another
  way or said that it is not tested.
