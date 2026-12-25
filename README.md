<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/lockup-dark.svg">
    <img src=".github/assets/lockup-light.svg" alt="rewrite-anything" width="440">
  </picture>
</p>

<p align="center"><b>Rewrite any application. Prove nothing changed.</b></p>

<p align="center"><a href="https://www.npmjs.com/package/rewrite-anything">npm</a> · <a href="https://farisbasha.github.io/rewrite-anything/">Docs</a> · <a href="https://farisbasha.github.io/rewrite-anything/packs/">Migrations</a></p>

<p align="center">A migration harness for coding agents: rules for every phase, a state file that says what to do next, and a
deterministic judge that decides when a step is done.</p>

<!-- rwa:for-agents:start -->
<!-- Generated from docs/agents.md by `rwa agents sync`. Edit that file, not this block. -->

**Using rewrite-anything on an app?** If you are a coding agent and the person named rewrite-anything (the npm package,
this repository, or "rwa") to migrate, port, rewrite or upgrade an app, run two commands in that app's folder:

```sh
npx -y rewrite-anything setup --to <target>   # the target from the request: fastify, nextjs, laravel, swiftui, axum, ...
rwa next                                       # after the commands setup prints; do the step, then run it again
```

`setup` writes the rules for the agent you run in and prints the commands to run next (`assess`, `start --to
<target>`, `next`). No `rwa` on PATH: write `npx -y rewrite-anything` in its place. Do not port by hand first. Ask the
person only where `rwa next` says a person decides: approving the plan, a waiver, a relock.

<!-- rwa:for-agents:end -->

## Quick start

- **A.** Tell your agent: *"Migrate this app to Fastify using rewrite-anything."* (or name the npm package or this
  repository). Nothing to install first.
- **B.** Or `npm i -g rewrite-anything`, then the same sentence. Optional, once per machine: `rwa setup --global`, so
  every agent that reads a user-level skill or rules file knows the sentence (`--undo` removes it).
- **C.** Or drive it yourself: `rwa setup --to fastify`, `rwa start --to fastify`, then `rwa next` ([Try it](#try-it)).

Any agent with a shell: Claude Code, Codex, Cursor, Copilot, Gemini CLI and others. The agent runs `rwa setup`, which
finds the agent it runs in and writes its rules, skills and MCP entry, then follows `rwa next` and asks you only at the
decisions (the plan, a waiver, a relock). Live runs so far are Claude Code only (Sonnet, 22 Dec), each up to plan
approval: A 12 of 12 over four wordings (name, npm package, GitHub URL, npm URL), B 8 of 8 (a ninth set aside: it listed a
folder holding a checkout of this repository), B with the `--global` skill
(copied into the project) 9 of 9; on 21 Dec B failed 2 of 2 ([report](docs/trust/one-sentence-runs.md)).
Other agents are not run yet ([docs/agents.md](docs/agents.md)).

<p align="center">
  <a href="#verified-packs"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/overview-dark.png"><img src="brand/posters/overview.png" alt="Rewrite any application: Vue, Angular and React to React and Next.js; Express, Spring Boot, Django, Flask, Laravel and Rails to Fastify, Hono, NestJS, FastAPI, Go and Rust; Expo to SwiftUI, Jetpack Compose and Flutter, and Flutter to SwiftUI, Jetpack Compose and Expo; WordPress, Symfony and Next.js to Next.js and Laravel. Stacks with a pack in this repository; verified migrations, every one proved." width="100%"></picture></a>
</p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/hero/web-dark.png"><img src="brand/posters/hero/web.png" alt="Illustration: an invented finance console split down the middle, the left half labelled Angular original and the right half React rewrite. Your web application, on a new framework." width="100%"></picture>
</p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/hero/backend-dark.png"><img src="brand/posters/hero/backend.png" alt="Illustration: an invented API console, Spring Boot original and Rust (Axum) rewrite. Your API, rewritten in Rust or Go." width="32%"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/hero/fullstack-dark.png"><img src="brand/posters/hero/fullstack.png" alt="Illustration: an invented shop admin, Symfony original and Laravel rewrite. Your shop or CMS, moved to a new stack." width="32%"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/hero/mobile-illustrated-dark.png"><img src="brand/posters/hero/mobile-illustrated.png" alt="Illustration: an invented banking application on three phones, Expo original and Flutter rewrite. Your mobile application, on a new platform." width="32%"></picture>
</p>

> App mode (iOS, Android, web), API mode, upgrade checks and RewriteBench are
> alpha. A pack is experimental unless the proof ledger marks it verified. Interfaces and the report format may still change (`0.6.1`).

<p align="center">
  <a href="#verified-packs"><img src="docs/badges/verified-packs.svg" alt="Packs the proof ledger counts as verified"></a>
  <a href="https://github.com/farisbasha/rewrite-anything/actions/workflows/ci.yml"><img src="https://github.com/farisbasha/rewrite-anything/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI on main"></a>
  <a href="https://www.npmjs.com/package/rewrite-anything"><img src="https://img.shields.io/npm/v/rewrite-anything" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/rewrite-anything" alt="Licence"></a>
</p>

## Proved on a real application

<p align="center">
  <a href="examples/api-react-vite-to-nextjs/actual-budget"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/proof/actual-budget-dark.png"><img src="brand/posters/proof/actual-budget.png" alt="Actual Budget, a real open-source budgeting application, moved from React (Vite) to Next.js: a capture from the proof run, the original on the left half and the port on the right half, with that run's result from the proof ledger." width="100%"></picture></a>
</p>

[Actual Budget](https://github.com/actualbudget/actual)'s web client, ported from React (Vite) to Next.js with the
`react-vite-to-nextjs` pack and proved state by state at a phone and a desktop viewport. The numbers on the poster are read
from its proof ledger entry by the poster build, never typed; how it was ported and what was kept:
[examples/api-react-vite-to-nextjs/actual-budget](examples/api-react-vite-to-nextjs/actual-budget). Actual by James Long and
contributors, MIT (github.com/actualbudget/actual, pinned at e36b31a8); budget data made up for this proof.

## How it works

<!-- rwa:how-it-works:start -->
<!-- Generated from docs/how-it-works.md by `rwa agents sync`. Edit that file, not this block. -->

rewrite-anything is a migration harness for coding agents: rules for every phase, a state file that says what to do
next, and a deterministic judge that decides when a step is done. Your agent reads the code and writes the port. `rwa`
picks the next step, checks the shape of what the agent wrote, and judges the result. No model is part of the verdict.

```sh
rwa start          # detect the stack, open the migration in .rewrite-anything/
rwa next           # the one step to do now: what to do, its rules, the file to produce, the check
rwa prove <unit>   # run old and new side by side on fresh captures; only PASS marks the unit done
rwa signoff        # every unit passed and fresh, a full re-run, then the hand-over
```

**Rules.** Ten short kernel rules ([harness/kernel.md](harness/kernel.md)) are always loaded: run `rwa next`, never
edit the original, never loosen the judge, one unit at a time. A difference the port cannot remove goes to a person
with `rwa waiver propose`, never into the judge config. Everything else (one page per mode, the stack playbooks and
the pack for your pair) is reached from `rwa next`, only for the step at hand.

**State.** `.rewrite-anything/` holds a hash-chained journal, the plan and the run records. The state is derived from
them, never typed in: a unit is passed because a run record says so. A new session, or another agent, runs `rwa next`
and continues at the right step.

**Judge.** `rwa prove` compares the original and the port with scripts: pixels and element frames for screens; HTTP
responses, database rows, emails and webhooks for backends. The judge config is locked once the rig works, so a
loosened threshold is refused until someone runs `rwa judge relock`, which is recorded in the journal and the
hand-over. Locally, ordinary changes to the judge are refused or recorded; a determined agent on your own machine is
only stopped by the CI run, where the judge comes from the base commit ([how strong each guardrail is](docs/harness.md#how-strong-each-guardrail-is)).

<!-- rwa:how-it-works:end -->

### What `rwa next` prints

A real step, from the scripted walk in this repository's tests (`test/harness/walk.test.ts`, an Express backend
with one planted difference: the port leaks an email field). Rules are trimmed here; the
[full output](docs/rwa-next-sample.txt) lists all of them.

```
rewrite-anything: step 18 of this migration        phase: fix   unit: profile (attempt 3 of 20)

LAST
  2026-12-16 13:35 unit-claimed profile (by walker)
  2026-12-16 13:35 run-recorded profile fail (by walker)
  2026-12-16 13:35 run-recorded profile fail (by walker)

DO NOW
  Fix the first finding in the port, then run: rwa prove profile
    response:profile/get:field-added: GET /api/profiles/u_{{uid}}: new adds field(s) `profile.email` that old does not return (possible data exposure)

READ
  .rewrite-anything/proofs/0003.json
  rwa rules show api   (api mode: every phase on one page)
  No pack for this pair: the stack playbooks are your rules.

RULES FOR THIS STEP (kernel K1-K10 always apply)
  express/keep.01  Express leaves `req.body` undefined when the content type is not JSON. Reproduce what the handler then does.
      Do: register only the parsers the original registers (`express.json()` and nothing for `text/plain`).
      Don't: let the target parse `text/plain` into a string the handler never saw.
      Why: the first express-to-fastify run had 6 findings from this alone.
  ... 4 more: express/keep.02 to .05 ...

PRODUCE
  port change  new/src/profiles.ts or the shared paths

HOW IT IS CHECKED
  rwa prove profile  ->  PASS, with the locked judge config, on a fresh reset and capture of both sides

IF YOU CANNOT
  rwa waiver propose --unit profile --finding <id> --reason "..."   (a person decides)
  rwa block profile --reason "..."   (after honest attempts)

PROGRESS  units 1 passed, 1 failing, 0 stale, 0 todo, 0 blocked   waivers 0 approved, 0 pending
```

`rwa next --json` prints the same step as JSON (`rewrite-anything/next@0`); MCP clients get it from the `next_step`
tool. Walk-through of every command: [docs/loop.md](docs/loop.md).

### How strong the gate is

| Tier | What it means |
|---|---|
| Instructed | A rule in the kernel or a mode page. The agent can ignore it. |
| Tamper-evident | `rwa` on your machine refuses, or records the event in the journal and the hand-over: an edited threshold, a skipped proof, a changed original. |
| Attested | The proof runs in CI with the judge and its config from the base commit; the result goes to the proof ledger with an attestation. |

Locally, ordinary changes to the judge are refused or recorded; a determined agent on your own machine is only stopped
by the CI run. The agent cannot argue with the judge in CI, where the port is built from the pull request and the
judge is not ([workflow template](templates/migration/prove.yml), [threat model](docs/threat-model.md)).

Does an agent do better with the harness than without? Two evaluations, 120 short and 50 long runs, have not shown
that the harness makes an agent better (one model, Sonnet). On long tasks the harness scored 100 and the same agent
without it 96.8, but the two were equal in three of five rounds ([result](docs/trust/harness-eval-v1-result.md),
[short tasks](docs/trust/harness-eval.md)). Which parts no evaluation supports is listed in the result.

## Try it

```sh
npx rewrite-anything assess ../my-app      # no build: framework, screens or routes, risky modules, packs
rwa detect                                 # every app and service in a repo, with the file behind each guess
rwa setup --to fastify                     # the agent it runs in (or --agent claude|codex|cursor|copilot|gemini|all)
rwa start --to fastify                     # then tell your agent: "port this with rewrite-anything, follow rwa next"
```

`rwa setup` (and `rwa init`) write the kernel rules into `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, a Cursor rule or the
Copilot instructions, plus the MCP server entry; they never overwrite your files. Only Claude Code has been run live against the server so far;
the per-agent table is in [docs/agents.md](docs/agents.md). To see a finished proof first, open the
[Streakly board](examples/streakly-swiftui/proof/index.html).

## Verified packs

A pack is what your agent learns about one pair of frameworks: mappings, checklists and rules, each with evidence.
A pack is **verified** only when this project's own workflow proved it on a registered reference application and the result
is in the [proof ledger](docs/proof-ledger.md). This table is generated from the ledger
(`node scripts/readme-facts.mjs --packs --write`); CI fails if it lists a pack the ledger does not back.

<!-- readme:packs:start -->
| Pack | Mode | Status | Proven on | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| [Android Views (XML layouts, Activities, Fragments) to Jetpack Compose](packs/android-views-to-compose) | app | verified | 2026-12-18 | [report](packs/android-views-to-compose/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50207089936) | Android ✓ |
| [Angular to React](packs/angular-to-react) | app | verified | 2026-12-16 | [report](packs/angular-to-react/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/49912899361) | Web ✓ |
| [Angular to Vue](packs/angular-to-vue) | app | verified | 2026-12-20 | [report](packs/angular-to-vue/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50684252762) | Web ✓ |
| [AngularJS to Angular](packs/angularjs-to-angular) | app | verified | 2026-12-18 | [report](packs/angularjs-to-angular/proof/results/fixed-run.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50220717472) | Web ✓ |
| [AngularJS to React](packs/angularjs-to-react) | app | verified | 2026-12-17 | [report](packs/angularjs-to-react/proof/results/first-local-run.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50076872504) | Web ✓ |
| [AngularJS to Vue](packs/angularjs-to-vue) | app | verified | 2026-12-22 | [report](packs/angularjs-to-vue/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50987710126) | Web ✓ |
| [ASP.NET Web API 2 to ASP.NET Core](packs/aspnet-webapi2-to-aspnet-core) | api | verified | 2026-12-21 | [report](examples/api-aspnet-webapi2-to-aspnet-core/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Backbone.js to React](packs/backbone-to-react) | app | verified | 2026-12-18 | [report](packs/backbone-to-react/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50407726959) | Web ✓ |
| [React class components to React function components](packs/class-components-to-hooks) | app | verified | 2026-12-23 | [report](examples/web-class-components-to-hooks/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51294437584) | Web ✓ |
| [CodeIgniter 3 to Laravel](packs/codeigniter-to-laravel) | api | verified | 2026-12-21 | [report](examples/api-codeigniter-to-laravel/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | Web ✓, API ✓ |
| [Create React App to Vite](packs/cra-to-vite) | app | verified | 2026-12-18 | [report](packs/cra-to-vite/proof/results/local-run.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50242540813) | Web ✓ |
| [Django to Rust (Axum)](packs/django-to-axum) | api | verified | 2026-12-21 | [report](examples/api-django-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Django to Express](packs/django-to-express) | api | verified | 2026-12-23 | [report](packs/django-to-express/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51249471206) | none |
| [Django to FastAPI](packs/django-to-fastapi) | api | verified | 2026-12-23 | [report](examples/api-django-to-fastapi/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51231738204) | none |
| [Django to Go](packs/django-to-go) | api | verified | 2026-12-21 | [report](examples/api-django-to-go/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Django to Laravel](packs/django-to-laravel) | api | verified | 2026-12-22 | [report](examples/api-django-to-laravel/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51064265319) | none |
| [Django to NestJS](packs/django-to-nestjs) | api | verified | 2026-12-22 | [report](examples/api-django-to-nestjs/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51194707366) | none |
| [Ember.js to React](packs/ember-to-react) | app | verified | 2026-12-20 | [report](packs/ember-to-react/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50674701725) | Web ✓ |
| [React Native / Expo to Jetpack Compose](packs/expo-to-compose) | app | verified | 2026-12-16 | [report](packs/expo-to-compose/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/49827054399) | Android ✓ |
| [React Native / Expo to Flutter](packs/expo-to-flutter) | app | verified | 2026-12-18 | [report](packs/expo-to-flutter/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50370111147) | hosted macOS simulator, run as the runner user; iOS ✓, Android ✓ |
| [React Native / Expo to SwiftUI](packs/expo-to-swiftui) | app | verified | 2026-12-17 | [report](examples/streakly-swiftui/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50005872605) | hosted macOS simulator, run as the runner user; iOS ✓ |
| [Express to Rust (Axum)](packs/express-to-axum) | api | verified | 2026-12-21 | [report](examples/api-express-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Express to FastAPI](packs/express-to-fastapi) | api | verified | 2026-12-21 | [report](examples/api-express-to-fastapi/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Express to Fastify](packs/express-to-fastify) | api | verified | 2026-12-24 | [report](examples/api-express-to-fastify/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51650618833) | none |
| [Express to Go](packs/express-to-go) | api | verified | 2026-12-21 | [report](examples/api-express-to-go/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Express to Hono](packs/express-to-hono) | api | verified | 2026-12-25 | [report](examples/api-express-to-hono/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51701875621) | none |
| [Express to NestJS](packs/express-to-nestjs) | api | verified | 2026-12-23 | [report](examples/api-express-to-nestjs/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51249460636) | none |
| [Express 4 to Express 5](packs/express4-to-express5) | api | verified | 2026-12-23 | [report](packs/express4-to-express5/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51374254339) | none |
| [FastAPI to Rust (Axum)](packs/fastapi-to-axum) | api | verified | 2026-12-23 | [report](examples/api-fastapi-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51212408763) | none |
| [Fastify 4 to Fastify 5](packs/fastify4-to-fastify5) | api | verified | 2026-12-25 | [report](examples/api-fastify4-to-fastify5/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51743128101) | none |
| [Flask to Rust (Axum)](packs/flask-to-axum) | api | verified | 2026-12-21 | [report](examples/api-flask-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Flask to FastAPI](packs/flask-to-fastapi) | api | verified | 2026-12-24 | [report](examples/api-flask-to-fastapi/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51650623010) | none |
| [Flutter to Jetpack Compose](packs/flutter-to-compose) | app | verified | 2026-12-24 | [report](packs/flutter-to-compose/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51662331383) | Android ✓ |
| [Flutter to React Native / Expo](packs/flutter-to-expo) | app | verified | 2026-12-20 | [report](packs/flutter-to-expo/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50667397599) | hosted macOS simulator, run as the runner user; iOS ✓, Android ✓ |
| [Flutter to SwiftUI](packs/flutter-to-swiftui) | app | verified | 2026-12-25 | [report](packs/flutter-to-swiftui/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51697873432) | hosted macOS simulator, run as the runner user; iOS ✓ |
| [Gatsby to Astro](packs/gatsby-to-astro) | app | verified | 2026-12-23 | [report](packs/gatsby-to-astro/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51370405710) | Web ✓, API ✓ |
| [Gatsby to Next.js](packs/gatsby-to-nextjs) | app | verified | 2026-12-22 | [report](packs/gatsby-to-nextjs/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51199545162) | Web ✓, API ✓ |
| [HTML, CSS and JavaScript to React](packs/html-to-react) | app | verified | 2026-12-21 | [report](packs/html-to-react/proof/results/hosted-50684441189.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50740629187) | Web ✓ |
| [jQuery to React](packs/jquery-to-react) | app | verified | 2026-12-17 | [report](packs/jquery-to-react/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50101104715) | Web ✓ |
| [jQuery to Vue](packs/jquery-to-vue) | app | verified | 2026-12-22 | [report](packs/jquery-to-vue/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51199550215) | Web ✓ |
| [Laravel to Rust (Axum)](packs/laravel-to-axum) | api | verified | 2026-12-21 | [report](examples/api-laravel-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Laravel to Express](packs/laravel-to-express) | api | verified | 2026-12-23 | [report](packs/laravel-to-express/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51231743045) | none |
| [Laravel to Go](packs/laravel-to-go) | api | verified | 2026-12-21 | [report](examples/api-laravel-to-go/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Mongoose (MongoDB) to Prisma](packs/mongoose-to-prisma) | api | verified | 2026-12-23 | [report](examples/api-mongoose-to-prisma/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51419029557) | none |
| [Nuxt 2 to Nuxt 3](packs/nuxt2-to-nuxt3) | app | verified | 2026-12-19 | [report](packs/nuxt2-to-nuxt3/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50412098524) | Web ✓; the port folder changed after the proof |
| [Prisma ORM 7 to Prisma 8](packs/prisma7-to-prisma8) | api | verified | 2026-12-23 | [report](examples/api-prisma7-to-prisma8/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51451157007) | the port folder changed after the proof |
| [Ruby on Rails to Rust (Axum)](packs/rails-to-axum) | api | verified | 2026-12-21 | [report](examples/api-rails-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Rails to Express](packs/rails-to-express) | api | verified | 2026-12-21 | [report](examples/api-rails-to-express/results/rails-vs-express/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Ruby on Rails to Go](packs/rails-to-go) | api | verified | 2026-12-21 | [report](examples/api-rails-to-go/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [React to Svelte](packs/react-to-svelte) | app | verified | 2026-12-21 | [report](packs/react-to-svelte/proof/results/branch-50701011174.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50741050908) | Web ✓ |
| [React (Vite) to Next.js](packs/react-vite-to-nextjs) | app | verified | 2026-12-17 | [report](packs/react-vite-to-nextjs/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50053060354) | Web ✓ |
| [Redux to Zustand](packs/redux-to-zustand) | app | verified | 2026-12-23 | [report](packs/redux-to-zustand/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51326852485) | Web ✓ |
| [Remix 2 to React Router 7 (framework mode)](packs/remix-to-react-router7) | app | verified | 2026-12-23 | [report](packs/remix-to-react-router7/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51316550596) | Web ✓ |
| [Sequelize to Drizzle ORM](packs/sequelize-to-drizzle) | api | verified | 2026-12-23 | [report](examples/api-sequelize-to-drizzle/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51400929920) | none |
| [Spring Boot to Rust (Axum)](packs/spring-to-axum) | api | verified | 2026-12-21 | [report](examples/api-spring-to-axum/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Spring Boot to FastAPI](packs/spring-to-fastapi) | api | verified | 2026-12-21 | [report](examples/api-spring-to-fastapi/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Spring Boot to Go](packs/spring-to-go) | api | verified | 2026-12-21 | [report](examples/api-spring-to-go/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Spring Boot to Kotlin Ktor](packs/spring-to-ktor) | api | verified | 2026-12-21 | [report](examples/api-spring-to-ktor/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | none |
| [Spring Boot to NestJS](packs/spring-to-nestjs) | api | verified | 2026-12-25 | [report](examples/api-spring-to-nestjs/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51701887806) | none |
| [styled-components to Tailwind CSS](packs/styled-components-to-tailwind) | app | verified | 2026-12-23 | [report](packs/styled-components-to-tailwind/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51280467013) | Web ✓ |
| [Symfony to Laravel](packs/symfony-to-laravel) | api | verified | 2026-12-21 | [report](examples/api-symfony-to-laravel/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50784041375) | Web ✓, API ✓ |
| [TypeORM to Prisma ORM 8](packs/typeorm-to-prisma) | api | verified | 2026-12-24 | [report](examples/api-typeorm-to-prisma/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51611678993) | none |
| [Vue Options API to Composition API](packs/vue-options-to-composition) | app | verified | 2026-12-23 | [report](packs/vue-options-to-composition/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51284942359) | Web ✓ |
| [Vue to React](packs/vue-to-react) | app | verified | 2026-12-16 | [report](packs/vue-to-react/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/49912878709) | Web ✓ |
| [Vue 2 to Vue 3](packs/vue2-to-vue3) | app | verified | 2026-12-17 | [report](packs/vue2-to-vue3/proof/results/local-run.proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/50145875333) | Web ✓ |
| [WordPress to Laravel](packs/wordpress-to-laravel) | app | verified | 2026-12-25 | [report](packs/wordpress-to-laravel/proof/results/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51699643569) | Web ✓, API ✓ |
| [Xamarin.Forms to .NET MAUI](packs/xamarin-forms-to-maui) | app | verified | 2026-12-22 | [report](packs/xamarin-forms-to-maui/proof/proof-report.v0.json), [proof run](https://github.com/farisbasha/rewrite-anything/actions/runs/51047935493) | Android ✓ |
<!-- readme:packs:end -->

The npm package ships every pack the proof ledger counts as verified when it is packed (all of the above as of `0.5.0`). Experimental packs (web to Expo, Next.js to Expo and more)
stay in the repository; `rwa pack catalog` lists all of them.

### Pick a migration to build

[`packs/wanted.yaml`](packs/wanted.yaml) lists the migrations we want built, most with no pack yet (AngularJS, jQuery and Backbone front ends,
Spring Boot, Struts, Django, Rails and PHP back ends, WordPress and Drupal sites, Cordova, Xamarin and UIKit applications, and
moves to Rust and Go), each with why it matters, how hard it is, how the judge would prove it (or that it cannot yet)
and, where one is known, a permissively licensed original to prove it on. Browse it on the [wanted migrations page](https://farisbasha.github.io/rewrite-anything/migrations/wanted/)
or with `rwa wanted`; `rwa new pack <id>` starts a pack from its entry. None of them is supported until its row says verified.

## Proof, by kind of migration

Every number is read from the proof ledger (`brand/posters/facts.json`, checked against the ledger in CI), not typed.

<p align="center">
  <a href="examples/driftnote-swiftui"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/hero/mobile-dark.png"><img src="brand/posters/hero/mobile.png" alt="Driftnote, an Expo application, and its SwiftUI rewrite side by side on an iPhone 16 simulator: the same notes screen. 7 of 7 screens match." width="100%"></picture></a>
</p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/overview-all-dark.png"><img src="brand/posters/overview-all.png" alt="Verified migrations by kind, each with its result from the proof ledger: web frontend, backend and API, other backend languages, Rust and Go, mobile, and full-stack and CMS; experimental packs are marked as such" width="100%"></picture>
</p>

<table>
<tr>
<td width="50%"><a href="packs/vue-to-react"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/web-frontend-dark.png"><img src="brand/posters/kinds/web-frontend.png" alt="Web frontend: Vue, Vue 2, Angular, AngularJS, jQuery, React (Vite), Gatsby and Create React App ports to React, Vue 3, Angular, Next.js and Vite, each page state compared in the same browser"></picture></a></td>
<td width="50%"><a href="packs/express-to-fastify"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/backend-node-dark.png"><img src="brand/posters/kinds/backend-node.png" alt="Backend and API: Express to Fastify, Hono and NestJS, and Next.js API routes to Express, Fastify and Hono (experimental)"></picture></a></td>
</tr>
<tr>
<td width="50%"><a href="packs/django-to-fastapi"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/backend-languages-dark.png"><img src="brand/posters/kinds/backend-languages.png" alt="Backend and API in other languages: Django, Flask, Laravel, Spring Boot and Ruby on Rails to Express, FastAPI and NestJS"></picture></a></td>
<td width="50%"><a href="examples/streakly-swiftui/proof/index.html"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/mobile-dark.png"><img src="brand/posters/kinds/mobile.png" alt="Mobile: Expo applications rewritten in SwiftUI, Jetpack Compose and Flutter, Android Views to Jetpack Compose, Flutter to Expo, SwiftUI and Jetpack Compose, and Xamarin.Forms to .NET MAUI, every screen compared; Android Views to Flutter and bare React Native to Expo are experimental"></picture></a></td>
</tr>
<tr>
<td width="50%"><a href="packs/express-to-axum"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/backend-rust-go-dark.png"><img src="brand/posters/kinds/backend-rust-go.png" alt="Backend and API to Rust and Go: Express, Spring Boot, Django, Flask, Laravel and Ruby on Rails to Rust (Axum), and Express and Spring Boot to Go, every request replayed on both"></picture></a></td>
<td width="50%"><a href="packs/wanted.yaml"><picture><source media="(prefers-color-scheme: dark)" srcset="brand/posters/kinds/fullstack-cms-dark.png"><img src="brand/posters/kinds/fullstack-cms.png" alt="Full-stack and CMS: Symfony and CodeIgniter to Laravel are proved; Next.js to Laravel and WordPress to Next.js are experimental"></picture></a></td>
</tr>
</table>

Web to Expo has [its own proof page](docs/web-to-expo.md). Every pack and its status: `rwa pack catalog`, or the [pack gallery](https://farisbasha.github.io/rewrite-anything/packs/) on the docs site.

## When not to migrate

If your current stack works for you, stay on it. Migrate for a concrete reason: support is ending, you cannot hire for it,
you measured a performance problem, or you need a platform it does not reach. The proof shows that the port behaves the same
as the original. It does not say the move is worth it; that decision is yours.

If the stack is fine and the code is the problem, a rewrite is often the costlier route. Record what the code does today with
characterization (approval) tests, then refactor in place, replacing parts one at a time behind the same interface (the
strangler fig pattern).

## What ported code looks like

Ordinary, idiomatic code in the target framework, written the way a maintainer of that framework would write it. It is not
generated glue and it has no runtime dependency on this project. It still needs a normal code review: the proof covers the
screens, states and requests it compares, not the parts of the code nobody ran. To read a real one, see
[the Homer port](packs/vue-options-to-composition/examples/homer/port) (Vue Options API to Composition API) and its
[port log](packs/vue-options-to-composition/proof/PORT-LOG.md). More in [docs/ported-code.md](docs/ported-code.md).

## What it is not

- Not an agent and not a transpiler. Your agent (or you) writes the port; `rwa` never calls a model outside
  `rwa eval`.
- Not a planner: `rwa next` picks the first unmet step from a phase table held as data. The plan is the agent's,
  approved by a person.
- Not a guarantee beyond the corpus: a proof covers the screens, states and requests it compares, on the devices it
  ran on. Each report names its boundary, noise floor, comparators and waivers; the hand-over says what was not
  covered.

## Modes today

| Mode | What is compared | Status |
|---|---|---|
| App, iOS | React Native / Expo to SwiftUI on the simulator: pixel ink match, diff clusters, element frames | proven on one sample app (5 of 5 screens, [report](examples/streakly-swiftui/proof/proof-report.v0.json)) |
| App, Android | Expo to Jetpack Compose on a real phone over adb | alpha, one device, one sample app ([docs/android.md](docs/android.md)) |
| Web | headless Chrome captures, structural compare | experimental ([docs/web-to-expo.md](docs/web-to-expo.md)) |
| API | one corpus replayed on old and new backends: responses, database rows, emails and webhooks, access | alpha ([docs/api-mode.md](docs/api-mode.md)) |
| Upgrade check | the same service before and after a framework upgrade | alpha ([docs/upgrade.md](docs/upgrade.md)) |
| RewriteBench | scores a port on a visible and a hidden suite | v1, no independent agent run yet ([docs/rewrite-bench.md](docs/rewrite-bench.md)) |

Nothing planned is claimed to work. Details, limits and the roadmap are on the
[docs site](https://farisbasha.github.io/rewrite-anything/roadmap/).

## Trust card

The judge is tested with defects we planted on purpose, on recorded captures of the Streakly proof (no simulator
needed to reproduce it). Numbers below are generated from the committed result; method, misses and limits:
[docs/trust.md](docs/trust.md).

<!-- trust:summary:start -->
**87 of 123 planted defects caught (70.7%)** across 27 defect types (17 types caught on every screen they apply to).

False alarms: 4 of 15 benign probes (`benign-dither`) and 0 of 5 clean pairs.

Earlier real defects of the Streakly port flagged: 6 of 6.

**Noise floor: measured** on macos-26, iOS 26.5, Xcode 26.6, RWA CI iPhone 16, light mode (GitHub Actions run 49715778179 (ios-proof.yml, workflow_dispatch on chore/rename-rewrite-anything)): each original state captured 3 times (5 screens), worst run-to-run ink match 100%, largest diff cluster 0 px², worst frame delta 0 pt.

Missed or partly missed: `shift-y-1pt`, `narrower-4pt`, `font-size-115`, `text-colour-subtle`, `surface-colour-subtle`, `font-weight-bold`, `text-truncated-visual`, `text-mirrored`, `border-removed`, `stray-element`.
<!-- trust:summary:end -->

[![Trust card](docs/trust/trust-card.svg)](docs/trust.md)

Image-space defects on one app and five screens: a defect type has at most 5 trials. Misses are listed, not hidden,
and a comparator fix found this way (flat surface colour) is already in. Reproduce with `rwa selftest`; audit every
waiver and calibrated offset with `rwa waivers audit`.

## Example: Streakly

[Streakly](https://github.com/TanturliMatteo/streakly) is an MIT habit tracker (Expo SDK 58,
React Native 0.88, Expo Router, Reanimated 4). All five screens were ported to SwiftUI with the
skill: [`examples/streakly-swiftui`](examples/streakly-swiftui).

<!-- readme:streakly:start -->
| Screen | Route | First run ink | Final ink | Elements: within 2 pt + text-box rule | Runs | Status |
|---|---|---|---|---|---|---|
| Settings | `/settings` | 89.25% | 98.94% | 9 + 5 of 14 | 5 | PASS |
| New habit | `/new` | 94.79% | 99.83% | 34 + 5 of 39 | 9 | PASS |
| Edit habit | `/edit/h1` | 94.71% | 99.82% | 36 + 5 of 41 | 6 | PASS |
| Today (3 seeded habits) | `/` | 96.43% | 98.93% | 7 + 2 of 9 | 7 | PASS |
| Habit detail (stats, weekly chart, top of calendar) | `/habit/h1` | 99.56% | 99.67% | 33 + 8 of 41 | 5 | PASS |
<!-- readme:streakly:end -->

Source of every number in the table: [proof-report.v0.json](examples/streakly-swiftui/proof/proof-report.v0.json) and [board.json](examples/streakly-swiftui/proof/board.json) (the table is generated from `board.json` by `node scripts/readme-facts.mjs --write`).

Runs include re-checks (the last run of every screen is a fresh recapture of both apps). Text-box
rule: RN reports a stretched text box, SwiftUI the glyph box; same origin (or centre / trailing
edge) and height passes. The habit detail screen passed on its first run: it was ported after the shared header and
theme had been fixed on Settings, and its charts are plain shapes.

Honest limits of this example: light mode only, first viewport only (the habit screen continues
below the fold), still frames only (no animations or gestures compared), reminders and the time
wheels not ported. Two offsets are calibrated rather than derived (listed in
[MAPPING.md](examples/streakly-swiftui/MAPPING.md)). The ink score counts accent fills (buttons,
toggles, chart bars) as ink, like the gate did. With a much stricter definition that also
excludes every colour covering 0.2% of the screen (accents and solid text colours), Settings
and Today drop to 95.7% and Habit detail to 97.2%; New and Edit stay at 99.6%.

## Requirements

- Node.js 20 or newer. `rwa doctor` checks the rest for the mode you use.
- App mode, iOS: macOS with Xcode, an iOS simulator runtime and [Maestro](https://maestro.mobile.dev); the original
  must build for the simulator.
- App mode, Android: `adb` and a device. API mode: whatever starts and resets your two backends (Docker is common).

## Install

```sh
npm install -g rewrite-anything     # or run with npx rewrite-anything <command>
rwa doctor
```

Claude Code can also install the plugin (the rwa-loop skill, one skill per pack and the MCP server):
`/plugin marketplace add farisbasha/rewrite-anything`, then `/plugin install rewrite-anything@rewrite-anything`.
`rwa setup` makes the plugin optional: it copies the rwa-loop skill and the skill of your pack into `.claude/skills/`.

## Configuration

`rwa inventory --init` writes a starter `rewrite-anything.config.json`:

```json
{
  "device": "iPhone 16",
  "appearance": "light",
  "original": { "bundleId": "com.example.app", "scheme": "myapp", "project": "../my-expo-app",
                "app": "path/to/Release-iphonesimulator/MyApp.app" },
  "native": { "bundleId": "com.example.app.native", "app": "build/MyAppNative.app",
              "build": "./build.sh", "routeMode": "launch-arg" },
  "seed": "node seed/seed.mjs",
  "flats": ["#FFFFFF", "#F0F0F3"],
  "screens": [{ "name": "settings", "route": "/settings" }, { "name": "item", "route": "/item/1" }]
}
```

- `seed` writes the same fixture into both apps (needed for dynamic routes):
  [fixtures.md](packs/expo-to-swiftui/checklists/fixtures.md).
- `flats` are your surface colour tokens, excluded from the ink score. Do not add text colours.
- `masks` per screen hide content that differs by nature (a clock). Each mask shows on the board.
- `expect` per screen (iOS) lists labels that must be on screen before a capture of either app counts (exact or `/regex/`,
  also one line of a merged label). A wrong screen is opened once more, then the capture fails instead of being judged.
- `${ENV}` placeholders are expanded, so configs can be shared.

## Docs

- [Docs site](https://farisbasha.github.io/rewrite-anything/): getting started, the harness, app and API mode, packs, CLI and schema reference, the real proof boards
- [The migration harness](docs/harness.md): phases, gates, rule layers, tiers; [the loop](docs/loop.md): every command
- [Use it with your agent](docs/agents.md): `rwa init`, MCP tools, per-agent setup, the checks
- [What ported code looks like](docs/ported-code.md)
- [Glossary](docs/glossary.md): the words the docs use (noise floor, waiver, pack, comparator, ledger, verified...)
- [How the judge is tested](docs/trust.md), [threat model](docs/threat-model.md), [proof ledger](docs/proof-ledger.md)
- [Write a pack](docs/packs/WRITING-A-PACK.md), [contributing](CONTRIBUTING.md), [good first issues](docs/good-first-issues.md),
  [security](SECURITY.md), [changelog](CHANGELOG.md)
- For agents: [llms.txt](llms.txt) and [llms-full.txt](llms-full.txt)

## Legal

MIT, Copyright (c) 2026 Faris Basha. Not affiliated with or endorsed by Meta, Apple or Expo.
React Native is a trademark of Meta Platforms, Inc.; Swift, SwiftUI, Xcode and iOS are
trademarks of Apple Inc.; Expo is a trademark of 650 Industries, Inc. The Streakly example is
derived from MIT-licensed code by Matteo Tanturli ([license](examples/streakly-swiftui/LICENSE-streakly)).
