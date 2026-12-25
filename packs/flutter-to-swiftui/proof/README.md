# Proof

Recorded in the [proof ledger](../../../docs/proof-ledger.md): attested entry `flutter-to-swiftui/2026-12-24-51642681488`, the
ledger run [51642681488](https://github.com/farisbasha/rewrite-anything/actions/runs/51642681488) of `ios-proof.yml` from `main`
(stack: Flutter 3.50.3, Swift 6.3.3, iOS 26.5, Xcode 26.6). The status is computed from the ledger, never typed in `pack.yaml`.

## Result

Ledger run [51642681488](https://github.com/farisbasha/rewrite-anything/actions/runs/51642681488) of `ios-proof.yml` from `main`, 24 Dec 2026 (the same scores as branch run 51551690251; this run also measured its own noise floor):
hosted simulator (iPhone 16, iOS 26.5, scale 3, light mode, first viewport). Original: Streaks (lenivalestevao/flutter-habit-tracker
at `1a7bcfa0`, Flutter 3.50.3), built by `examples/streaks-expo/original/build-original-ios.sh`. Port:
[`examples/streaks`](../examples/streaks), built with `swiftc` (`build.sh`, no Xcode project). Default thresholds (ink match ≥ 98.5 %,
largest cluster ≤ 150 px², frames within 2 pt).

| Screen | Ink match | Largest cluster | Elements within 2 pt | Status |
|---|---|---|---|---|
| today | 98.7% | 1 px² | 20 of 20 | PASS |
| habit | 99.42% | 0 px² | 14 of 15 | PASS |
| new | 99.05% | 72 px² | 51 of 51 | PASS |

Report (schema v0, the ledger entry's report): [`proof-report.v0.json`](proof-report.v0.json).

3 of 3 registered screens pass (stats is not registered on iOS, see PREREG). Noise floor of the original: 100 % ink match between
three captures of every screen, measured in this run, so the default thresholds stand. The first run
scored 98.03 / 95.15 / 99.05 % (run 51522748697); what changed in between is in [PORT-LOG.md](PORT-LOG.md). Planted defects:
[DEFECTS.md](DEFECTS.md).

Reproduce:

```sh
gh workflow run ios-proof.yml -f config=packs/flutter-to-swiftui/examples/streaks/rewrite-anything.config.json \
  -f from_framework=flutter -f to_framework=swiftui \
  -f original_build='bash examples/streaks-expo/original/build-original-ios.sh "$ORIG_OUT"' \
  -f source_repo=https://github.com/lenivalestevao/flutter-habit-tracker \
  -f source_sha=1a7bcfa0fa31cff26c418ca500bbabf6fb692652 -f app_name=Runner -f env_prefix=ORIGINAL -f noise_floor=true
```

## Not covered

- The stats screen (a debug build of the original paints an overflow stripe a release build does not; the Compose pack covers it).
- Behaviour after the first paint: taps, toggling a habit, adding one, navigation between routes, the delete dialog and the
  animations (ring, check pop, 7-day bars, sheet and dialog transitions). The port has them (`examples/streaks/MAPPING.md`); no
  registered state shows them.
- Dark mode and the navigation rail at 840 pt and wider: ported, not compared (no dark capture is registered, and the app is
  portrait iPhone only). The dark colour roles come from the same tonal-spot tables as the light ones and are not checked against pixels.
- Dynamic Type sizes, other devices; a physical iPhone.
- Scrolled content below the first viewport.
- Other Flutter, iOS or Xcode versions than the ones named above.
