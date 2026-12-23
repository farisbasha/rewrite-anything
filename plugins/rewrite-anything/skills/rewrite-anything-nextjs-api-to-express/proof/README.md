# Proof

One sample, one run, on 16 Dec 2026 on a Linux box (Docker, PostgreSQL 17):

- Original: [next-fullstack-realworld-app](https://github.com/likui628/next-fullstack-realworld-app), MIT, commit
  `896dad69e00c04946077bd4472c4a223dc7c0303` (Next.js 14.0.3, next-auth 4.24, Prisma 5.22).
- Port: [examples/api-nextjs-api-to-express](../../../examples/api-nextjs-api-to-express) (Express 4.21, Node 22).
- Report: [proof-report.v0.json](proof-report.v0.json) (schema v0, boundary `api`; check it with
  `rwa report validate`), [findings.json](findings.json), [board](report.html).
- First result (17 Dec, before response headers were compared in #502; the newest is under "Known difference" below): 186 of 186 items pass, no findings, noise floor 0 of 168 requests differ. 50 hand-written requests, 118 generated probes, 7 database tables, 11 access-matrix endpoints (hosted ledger run [49971955424](https://github.com/farisbasha/rewrite-anything/actions/runs/49971955424); the board below is from the earlier 171-item run).
- Seeded defects (plant one defect in the port, run, see if it is caught): 10 of 12 planted defects caught (baseline with no defect: 0 findings); missed: slug-suffix (not expected); session-cookie-not-httponly (expected: cookie flags are not compared)
  See [examples/api-nextjs-api-to-express/results/mutants.json](../../../examples/api-nextjs-api-to-express/results/mutants.json).

What the run does not show: server actions that mutate, uploads, edge runtime, revalidation, cookie attributes,
a second app. Read [docs/nextjs-to-express.md](../../../docs/nextjs-to-express.md).

Status: see `rwa pack check` (computed from the proof ledger).

## Known difference (ledger run 50375750426, 19 Dec 2026: 19 of 199, fail)

The committed report is a copy of ledger run 50375750426 from `main`, after #676, under the response-header comparison of #502.
Every finding left is one header: `Vary: next-router-prefetch, next-router-state-tree, next-url, rsc` on the Next.js original
(180 items, all `close`, none `fail`). Next.js 14.0.3 sets it on every App Router response before the route handler runs
(`base-server.ts`, `if (isAppPath) res.setHeader('vary', RSC_VARY_HEADER)`), whatever the request carries, and a handler can only
add to it. The answers themselves do not change with those request headers: experiment run 50368657023 sent every GET of the
corpus again with `RSC`, `Next-Router-State-Tree`, `Next-Url` and `Next-Router-Prefetch`, and the original and the port still differed in `Vary` only (details and
limits in issue [#638](https://github.com/farisbasha/rewrite-anything/issues/638)). Express serves no RSC payload, so sending
that `Vary` would claim variants that do not exist; this port does not, and the pack stays `experimental` until main decides
#638.

The three real port differences the first run under #502 found are fixed (#676): JSON is sent as `application/json` without a
charset (rule `routing.05`), the NextAuth answers carry no `Cache-Control` (`auth.15`), and a NextAuth POST body is read only
when its content type is JSON or a form (`auth.14`: the 415 probe of #503 now gets the original's 302 to `?csrf=true`).

## Planted defects re-run under the judge of 23 December

The judge changed on 23 December 2026 (#999): a defect counts as caught only through findings beyond the unchanged port's run, and the runner
records the findings the two runs share. All 12 defects were run again with the judge of `main` (`ab4af7be`),
[hosted run 51402446272](https://github.com/farisbasha/rewrite-anything/actions/runs/51402446272) (`api-mutants.yml`, `rwa prove api --no-probes --noise-runs 0`),
results in [examples/api-nextjs-api-to-express/results/mutants-2026-12-23.json](../../../examples/api-nextjs-api-to-express/results/mutants-2026-12-23.json).

**12 of 12 caught, 0 missed, 0 already failing in control** (before: 12 of 12 caught in `results/mutants.json`). The unchanged port's run is no longer
clean: it has 50 findings, the `Vary` header of the known difference above (Express serves none, the original lists the Next.js router headers), so the runner exits 2
("unexpected: baseline-unmodified") and the workflow job is red; the defects are counted beyond those 50. Each defect adds 2 to 12 findings
of its own (`password-stored-plain` 12, `update-no-slug-required` 7, the others 2 to 5). The summary line above this section (10 of 12 caught, baseline 0) is older than the committed `results/mutants.json`, which already read 12 of 12 with no baseline finding; it is left as it was.

Why the baseline went from 0 to 50 (checked 24 December): not the port and not a corpus change. `results/mutants.json` was run on 17 December
(#279), before response headers were compared (#502, 18 December, which added `vary`). This pair's corpus is its own 50 requests (no import of the
shared edge corpus of #929), and the run used `--no-probes`, so 50 = one `Vary` finding per request. The port has not changed since #676, the newest
ledger entry (repro run 50784041375, 21 December) has the same 180 `close` items, all `Vary` (181 findings), and #638 keeps `Vary` compared literally.
