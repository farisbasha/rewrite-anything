---
name: rewrite-anything-flutter-to-swiftui
description: Port a Flutter app to SwiftUI one screen at a time and check each screen against the original with rwa. Use when asked to rewrite, migrate or port a Flutter app (or some of its screens) to SwiftUI.
---

# Flutter to SwiftUI

Port a Flutter application to SwiftUI screen by screen, rebuilding what Flutter paints with SwiftUI primitives at Flutter's
own sizes. `rwa prove <screen>` captures the original and the port on the same iOS simulator and compares pixels and the
accessibility tree; a screen is done when it prints PASS at the default thresholds. The sibling pack `flutter-to-compose` ports the
same Flutter original to the other platform.

## Guardrails

- Do not change the original app. It is the reference.
- A screen is done only when `rwa prove <screen>` prints PASS. Never edit thresholds to make it pass.
- Keep a `MAPPING.md` next to the new app: every original file, the new file, every rule used.
- Flutter draws every pixel itself: rebuild Material widgets with SwiftUI primitives and Flutter's sizes; SwiftUI's own controls (`TabView`, `.sheet`, `Picker`) look different and fail the screen.
- Use Flutter's iOS fonts: the SF face, optical size and spacing Flutter's Skia draws, not SwiftUI's `Font.system` defaults (`flutter-to-expo/mappings/ios-rules.md`, rule 1).
- Keep the original's routes reachable with the `-RwaRoute` launch argument, and put labels where Flutter's semantics tree has them.

## Method

1. **Inventory.** `rwa inventory <flutter-app> --init` lists routes, plugins and platform channels; read `lib/` for the widget tree of each screen.
2. **Build the original once.** `bash examples/streaks-expo/original/build-original-ios.sh <out>` builds a Flutter original for the simulator (debug only: Flutter has no simulator release build); the route hook and capture mode are listed in `packs/flutter-to-expo/mappings/ios-original.md`.
3. **Scaffold the SwiftUI app.** A folder of Swift files compiled with `swiftc` into a simulator `.app` (`build.sh` of the example port), with the `-RwaRoute` launch argument opening each route.
4. **Port one screen.** Read the screen's Dart and every widget it builds (theme, text styles, Material defaults at the pinned Flutter version), then apply `mappings/`.
5. **Check loop.** Run `rwa prove <screen>`, fix one cause per iteration, rerun.
6. **Report.** Run `rwa report` and `rwa report convert` to keep the proof with the port.

## Rules in this pack

Ids are short; the full id is `flutter-to-swiftui/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (3) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (4) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (3) |
| [mappings/concepts.md](mappings/concepts.md) | port, fix | all | `routing.*` (1) |
| [mappings/measured.md](mappings/measured.md) | port, fix | all | `layout.*` (1), `a11y.*` (3), `input.*` (1) |
