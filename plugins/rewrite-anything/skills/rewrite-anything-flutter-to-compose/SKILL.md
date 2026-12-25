---
name: rewrite-anything-flutter-to-compose
description: Port a Flutter app to Jetpack Compose one screen at a time and check each screen against the original with rwa. Use when asked to rewrite, migrate or port a Flutter app (or some of its screens) to Jetpack Compose.
---

# Flutter to Jetpack Compose

Port a Flutter application to Jetpack Compose screen by screen, rebuilding what Flutter paints with Jetpack Compose primitives at Flutter's
own sizes. `rwa prove <screen>` captures the original and the port on the same Android emulator and compares pixels and the
accessibility tree; a screen is done when it prints PASS at the default thresholds. The sibling pack `flutter-to-swiftui` ports the
same Flutter original to the other platform.

## Guardrails

- Do not change the original app. It is the reference.
- A screen is done only when `rwa prove <screen>` prints PASS. Never edit thresholds to make it pass.
- Keep a `MAPPING.md` next to the new app: every original file, the new file, every rule used.
- Flutter draws every pixel itself: rebuild Material widgets from Compose foundation with Flutter's sizes; the Compose Material 3 components have other defaults (navigation bar 80 dp, chips, FAB) and fail the screen.
- A Flutter activity on Android 14 and older is not edge-to-edge at the bottom: keep the navigation strip black and outside the app (`flutter-to-expo/mappings/measured-on-emulator.md`, rule 1).
- Keep the original's routes reachable with the `RwaRoute` intent extra, and put labels where Flutter's semantics tree has them.

## Method

1. **Inventory.** `rwa inventory <flutter-app> --init` lists routes, plugins and platform channels; read `lib/` for the widget tree of each screen.
2. **Build the original once.** `bash examples/streaks-expo/original/build-original.sh <out>` builds a Flutter original as an x86_64 Release APK with the route hook (`packs/flutter-to-expo`).
3. **Scaffold the Jetpack Compose app.** A Gradle project with one `MainActivity` and Compose foundation only (`build.sh` of the example port), with the `RwaRoute` extra opening each route.
4. **Port one screen.** Read the screen's Dart and every widget it builds (theme, text styles, Material defaults at the pinned Flutter version), then apply `mappings/`.
5. **Check loop.** Run `rwa prove <screen>`, fix one cause per iteration, rerun.
6. **Report.** Run `rwa report` and `rwa report convert` to keep the proof with the port.

## Rules in this pack

Ids are short; the full id is `flutter-to-compose/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (3) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (4) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (3) |
| [mappings/concepts.md](mappings/concepts.md) | port, fix | all | `routing.*` (1) |
| [mappings/measured.md](mappings/measured.md) | port, fix | all | `layout.*` (3), `text.*` (2), `a11y.*` (1), `input.*` (1), `widgets.*` (1) |
