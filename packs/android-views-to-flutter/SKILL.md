---
name: rewrite-anything-android-views-to-flutter
description: Port a classic Android application (XML layouts, Activities and Fragments, Java or Kotlin, Support Library or AndroidX views) to Flutter one screen at a time, and check each screen against the original on an Android emulator with `rwa prove`. Use when asked to rewrite, migrate or move an Android Views application, or some of its screens, to Flutter.
---

# Android Views to Flutter, one checked screen at a time

You port screens. The `rwa` CLI (rewrite-anything) checks them. A screen is done only when `rwa prove <screen>` prints **PASS**. Never
mark a screen done on your own judgement, and never edit thresholds, masks or flats to make a screen pass.

Flutter draws every pixel itself: nothing of Android's view system or text rendering is reused, as it is in a Compose port. Two
things follow. Layout must be done in whole device pixels the way Views do it (`mappings/layout.md`), and text needs Android's
measurements to land where a TextView puts it (`mappings/text.md`). The element tree comes from Flutter's accessibility tree: keep it on.

**One application measured:** Minimal-Todo (Java, Support Library 23, targetSdk 23), `examples/minimal-todo-flutter` (PREREG.md,
PORT-LOG.md, the results in `proof/README.md`). The status comes from the proof ledger.

Requirements: Node 20+, `adb`, an Android emulator or device. Build the original and the port on a build host or a hosted runner
(`.github/workflows/android-proof.yml`), not on a small laptop. Run `npx rewrite-anything doctor --platform android` first.

## Guardrails

- **Do not change how the original looks or behaves.** Allowed build-time edits, each listed in PREREG.md: a route hook activity, a
  debuggable debug-signed Release build, unpublished dependencies from their pinned source, the JDK the old Gradle needs.
- **Facts from the platform, never pixels.** The port may ask Android for paths, the original's preferences, keyboard calls and text
  measurements. It may not show bitmaps Android drew, platform views or Android Views. Write this down before porting.
- **No number from a capture.** Sizes and colours come from the original's XML, the libraries' sources and resources at the versions
  it uses, and the rules here. Captures are a visual reference only.
- **Same data on both sides**: the original's file names, JSON keys and preference files, one fixture for both apps.
- **Port the bugs that show** (a theme applied too late, a forced keyboard, a dark form in light mode).
- **Keep a mapping file** (`MAPPING.md` next to the app): every original file to its Dart file, every rule used, every asset's licence.

## Method

1. **Inventory.** Every Activity (manifest), the Fragments, layouts, menus and dialogs, the libraries that draw views, `targetSdk`, the
   theme of each Activity and where code calls `setTheme`. Fetch the libraries' sources and the platform resources (pre-port.06).
2. **Build the original once** from a pinned commit (`examples/minimal-todo-compose/original/build-original.sh`); measure its noise floor.
3. **Scaffold the Flutter app**: `flutter create` plus an overlay (`snippets/MainActivity.kt`, a manifest with `debuggable`), the
   original's drawables as assets, `snippets/` for pixels, LinearLayout, text and drawables, `ensureSemantics()` in `main`.
4. **Launch it alone** on the run's device before any comparison (contrib.pack-app.05); fix what does not open; write LAUNCH.md.
5. **Port one screen**: read its XML and styles, resolve dimensions for the device's qualifiers, lay it out with `Linear`, draw text with
   `ViewText`, bitmaps with `DrawableBox`, behaviour and data per `mappings/screens-and-state.md`.
6. **Check loop.** `rwa prove <screen>`; read the element table first, then the clusters. Fix one cause per iteration and log it.
7. **Planted defects and report.** Prove each pre-registered defect (`RWA_DEFECT=<id>`, `android-proof.yml` with `defects: true`).

## Rules in this pack

Ids are short; the full id is `android-views-to-flutter/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [mappings/layout.md](mappings/layout.md) | port, fix | layout | `layout.*` (10) |
| [mappings/screens-and-state.md](mappings/screens-and-state.md) | plan, scaffold, port | navigation, state, storage | `screens.*` (7) |
| [mappings/text.md](mappings/text.md) | port, fix | text | `text.*` (9) |
| [mappings/widgets.md](mappings/widgets.md) | port, fix | widgets | `widgets.*` (13) |
