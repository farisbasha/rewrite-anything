# Glossary

The words the docs use, in one place, alphabetical. Each entry is short and links to a page that explains it in full.
Nothing here is new: if an entry and its page disagree, the page is right and this one is a bug. Please report it.

## Capture set

A committed set of native screenshots, original and port, together with the proof report they back. CI re-judges them
offline and fails when a recorded number does not reproduce. A pull request re-judges only a sample (two screens per
set); the weekly run covers every screen. See [reproducing captures](trust/reproducing-captures.md) and [CI](ci.md).

## Comparator

One check inside the judge. It looks at one thing about the original and the port (pixels, element frames,
accessibility, a flow checkpoint) and reports findings. In app mode the replica judge is itself a comparator, and the
others never back a `verified` pack on their own; in API mode the comparators decide the API verdict. Comparators are
built in and reviewed in this repository. See [writing a comparator](contributing/comparator.md) and the
[judge change policy](policies/judge-changes.md).

## Corpus

The list of requests an API proof replays against the original and the port. It is imported from Bruno, Postman or
OpenAPI, written in the config, or produced by a `command` importer you add yourself.
See [The corpus](api-mode.md#the-corpus) and [adapters](contributing/adapters.md).

## Driver

The code that drives one platform for the engine: an iOS simulator, an Android emulator or phone, or a browser. Not the
same as a profile. See [Packs, profiles and drivers](../CONTRIBUTING.md#packs-profiles-and-drivers) and, for
Android, [the Android driver](android.md).

## Experimental

The status of every pack whose computed status is neither verified nor stable. It is the default: nobody types a status
into a pack, it is computed from the [proof ledger](proof-ledger.md) and the pack's own checks.
See [how the status is computed](proof-ledger.md#how-the-status-is-computed).

## Finding

One problem the judge reports in the port, compared with the original. In the accessibility check each finding is
`regression` (the original is fine, the port is worse: it fails the accessibility verdict) or `inherited` (the original
has the same problem: a warning). Accessibility findings never change a screen's PASS or FAIL. See
[accessibility](a11y.md).

## Ledger

The record of proof runs: the `proofs` branch of this repository, one entry per run and application, appended and
never edited. Pack status is computed from it. `rwa ledger pull` copies it to `./proofs`.
See [the proof ledger](proof-ledger.md).

## Noise floor

How much the original varies from one run to the next, so that a perfect port is not failed at random.
In app mode, `rwa prove --noise-floor` captures each original state several times (3 by default), compares the runs
with each other and loosens a threshold only as far as it must; defaults are never tightened. In API mode the original
is run `noiseRuns` more times (default 1) and findings that differ between those runs are marked noise and not counted;
no threshold moves. See [Noise floor](trust.md#noise-floor) and [api-mode.md](api-mode.md).

## Pack

The knowledge for one migration pair (from, to): mappings, checklists and a skill for agents. Data only, in
`packs/<from>-to-<to>/`. See [writing a pack](packs/WRITING-A-PACK.md) and [pack style](packs/STYLE.md).

## Planted defects

Mistakes put into a port on purpose, with a written note beforehand of which check should notice each one. The count the
proof flags shows whether the judge has teeth. A run where nothing was compared scores `error`, never "caught".
See [planted defects](honesty.md#3-planted-defects-a-crash-is-not-a-catch).

## PREREG

`proof/PREREG.md` in a pack: the pre-registration. It names the application, its pinned commit, the states or requests
compared, the criteria and what is not compared. It is committed before the first port file; afterwards only its
"Amendments" section may change. See [writing a pack](packs/WRITING-A-PACK.md).

## Probe

A request the API proof generates by itself from a corpus endpoint, such as a missing auth header, a null body or a field
of the wrong type, to compare how the original and the port reject it.
See [Generated probes](api-mode.md#generated-probes).

## Profile

How the engine builds, runs and reads one framework. It is code under `src/modes/<mode>/profiles/<framework>/`, reviewed
like any other code. A pack is data; a profile is code.
See [Packs, profiles and drivers](../CONTRIBUTING.md#packs-profiles-and-drivers).

## Proof, proof run

A proof is the judge comparing a port with its original and writing a proof report. A proof run is one execution of it:
`rwa prove` locally, or a hosted workflow whose result may enter the ledger. Only the hosted workflow writes the ledger.
See [the loop](loop.md), [the proof ledger](proof-ledger.md) and [the proof rules in plain words](proof-rules.md).

## Replica judge

The comparator that compares what the original and the port look like (pixels and element frames). The accessibility check
is a second opinion next to it and never changes its PASS or FAIL. See [accessibility](a11y.md) and
[writing a comparator](contributing/comparator.md).

## Scope

A field of a finding: `regression` or `inherited`. Only comparator and accessibility findings carry it, see Finding and
[accessibility](a11y.md). It is not the plan's "out of scope" list, which holds what the plan leaves out, each with a
reason ([the loop](loop.md)).

## Sink

A catcher for something the application sends out, such as an SMTP sink for mail and an HTTP sink for webhooks, so the
proof can compare side effects. Contributors can add one: [adapters](contributing/adapters.md) and
[Adding an importer, database adapter or sink](api-mode.md#adding-an-importer-database-adapter-or-sink).

## Stable

A status above verified: two or more maintainers, three passing proofs in a row (at least two of them scheduled
repeat runs) and the newest from the last 180 days. See [how the status is computed](proof-ledger.md#how-the-status-is-computed).

## Surface

One part a port can cover: an iOS application, an Android application, web pages or an HTTP API. A pack is verified only when
the newest proof of every surface it declares passes. See [the proof rules in plain words](proof-rules.md#surfaces-every-part-you-claim-must-pass).

## Unit

One piece of the plan that is ported and proved on its own (a screen, a web state, an endpoint group or a flow). Several agents can work
at once with `rwa claim` and `rwa release`. See [the harness](harness.md) and [the loop](loop.md).

## Verified

A pack whose newest proof passes. Among other gates: every surface and every application it claims must pass, only
`prove` and `repro` entries decide (never the monthly `fresh` run), two cancelled runs in a row remove the status, there
is no `TODO(pack)`, evidence exists for every mapping and the examples licence is decided. Computed, never typed.
See [how the status is computed](proof-ledger.md#how-the-status-is-computed) and
[the proof rules in plain words](proof-rules.md).

## Waiver

An excuse for a finding, with a reason. In API mode it is listed in the config with its area, step, category and text; it
appears in the report, and one that matches nothing is reported as stale. In the harness an agent proposes it with
`rwa waiver propose --reason`; it counts only after a person runs `rwa waiver approve <id>`, until then the unit is
`waiting`, and the judge config file is never edited. See [api-mode.md](api-mode.md) and [the harness](harness.md).
