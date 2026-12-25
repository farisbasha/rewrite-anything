# Planted defects

The defects and the requests each is expected to show up in are fixed in [PREREG.md](PREREG.md): "Planted defects", then
amendment 1 (`static-dotfiles-ignored` added, 8 defects in all) and amendment 2 (`semicolon-delimiter-dropped` re-pointed to
two requests added after the scouts). Amendment 3 corrects the dependency named for `xml-parser-bumped`; amendment 4 records
that it could not be planted. They are run on the finished port with `scripts/api-proof/mutants.mjs` (hosted "API seeded
defects"); the table of results comes with the port.

Every score counts all 8 pre-registered defects, and is given two ways:

- Against the predictions written before the scouts. `semicolon-delimiter-dropped` was predicted caught by
  records/size-2-semicolon and insights/range-semicolon; those requests do not show it (amendment 2), so here it counts as
  missed whatever the run says.
- Against the predictions after amendment 2, where it is expected caught by the two path-semicolon requests.

`xml-parser-bumped` counts as not run in both (amendment 4): a defect that cannot be planted is neither caught nor missed.
`rate-limit-hook-default` is predicted missed in both.
