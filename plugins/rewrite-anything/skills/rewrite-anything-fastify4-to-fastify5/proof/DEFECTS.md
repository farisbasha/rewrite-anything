# Planted defects

The defects and the requests each is expected to show up in are fixed in [PREREG.md](PREREG.md): "Planted defects", then
amendment 1 (`static-dotfiles-ignored` added, 8 defects in all) and amendment 2 (`semicolon-delimiter-dropped`
re-pointed to two requests added after the scouts). Amendment 3 corrects the dependency named for `xml-parser-bumped`;
amendment 4 records that it could not be planted; amendment 8 corrects the reason given for the
`rate-limit-hook-default` miss. They are run on the finished port with `scripts/api-proof/mutants.mjs` (hosted "API
seeded defects"); the table of results comes with the port.

Every score counts all 8 pre-registered defects, and is given two ways:

- Against the predictions written before the scouts. `semicolon-delimiter-dropped` was predicted caught by
  records/size-2-semicolon and insights/range-semicolon; those requests do not show it (amendment 2), so here it counts
  as missed whatever the run says.
- Against the predictions after amendment 2, where it is expected caught by the two path-semicolon requests.

`xml-parser-bumped` counts as not run in both (amendment 4): a defect that cannot be planted is neither caught nor
missed. `rate-limit-hook-default` is predicted missed in both.

## Results

Run on the finished port (with the `plugins.08` change and the parser of PREREG amendment 11) and the final corpus (117
requests, no mask, the probes of amendment 8):
[run 51736618887](https://github.com/farisbasha/rewrite-anything/actions/runs/51736618887), 25 December 2026. The
unchanged control had no finding. `examples/api-fastify4-to-fastify5/results/mutants.json` holds the results of the
amendment 8 run, 51727226852: the same for every defect, with 116 findings where this run has 117 for the two helmet
defects (one more request). The
earlier runs, 51661224925 (with the mask), 51725378588 (amendment 7) and 51727226852 (amendment 8), gave the same
result for every defect.

**6 caught, 1 expected miss, 1 not run, of 8 pre-registered.** Against the predictions made before the scouts:
**5 of 8** (`semicolon-delimiter-dropped` counts as missed there, see above).

| Id | Predicted before the scouts | Predicted after amendment 2 | Result | What showed it |
|---|---|---|---|---|
| semicolon-delimiter-dropped | caught by records/size-2-semicolon, insights/range-semicolon | caught by the two path-semicolon requests | caught (4): counts as missed against the first prediction | first finding: `GET /api/heart;a=1` returns 404 on the defect, 200 on Fastify 4 |
| delete-empty-body-rejected | caught | caught | caught (4) | first finding: `DELETE /api/assets` (JSON, no body) returns 400 on the defect, 500 on Fastify 4 |
| helmet-coep-dropped | caught | caught | caught (117) | first finding: `GET /api/assets`, `cross-origin-embedder-policy` absent on the defect, `require-corp` on Fastify 4 |
| helmet-hsts-default | caught | caught | caught (117) | first finding: `GET /api/assets`, `strict-transport-security` `max-age=31536000` on the defect |
| params-has-own-property | caught | caught | caught (8) | first finding: `PUT /api/currencies/{{cur_id}}` returns 500 on the defect, 200 on Fastify 4 |
| xml-parser-bumped | caught | caught | not run | the patched port does not build (PREREG amendment 4) |
| rate-limit-hook-default | missed | missed | missed, as predicted | none: the limiter answers only on the static files and the not-found handler, and the corpus stays under the limit (PREREG amendment 8) |
| static-dotfiles-ignored | caught (amendment 1) | caught | caught (3) | first finding: `GET /.well-known/security.txt` is `text/html` (the single-page fallback) on the defect, `text/plain` on Fastify 4 |

The numbers in brackets are the findings beyond the control; the last column is the first of them, as the run logs it.
