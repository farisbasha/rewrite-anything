# Proof

Status: experimental. The ledger run from `main` waits for the workflow change that records this pack (PR #1131); until it is merged
the result below is a branch run and is not in the [proof ledger](../../../docs/proof-ledger.md).

## Result

Branch run [51551690251](https://github.com/farisbasha/rewrite-anything/actions/runs/51551690251) of `ios-proof.yml`, 24 Dec 2026:
hosted simulator (iPhone 16, iOS 26.5, scale 3, light mode, first viewport). Original: Streaks (lenivalestevao/flutter-habit-tracker
at `1a7bcfa0`, Flutter 3.50.3), built by `examples/streaks-expo/original/build-original-ios.sh`. Port:
[`examples/streaks`](../examples/streaks), built with `swiftc` (`build.sh`, no Xcode project). Default thresholds (ink match ≥ 98.5 %,
largest cluster ≤ 150 px², frames within 2 pt).

| Screen | Ink match | Largest cluster | Elements within 2 pt | Status |
|---|---|---|---|---|
| today | 98.7% | 1 px² | 20 of 20 | PASS |
| habit | 99.42% | 0 px² | 14 of 15 | PASS |
| new | 99.05% | 72 px² | 51 of 51 | PASS |

Report (schema v0, from that run): [`proof-report.v0.json`](proof-report.v0.json).

3 of 3 registered screens pass (stats is not registered on iOS, see PREREG). Noise floor of the original: 100 % ink match between
three captures of every screen (run 51542643597, the same port but for the switch fix), so the default thresholds stand. The first run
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
- Behaviour after the first paint: taps, toggling a habit, adding one, navigation between routes.
- Dark mode, Dynamic Type sizes, other devices; a physical iPhone.
- Scrolled content below the first viewport.
- Other Flutter, iOS or Xcode versions than the ones named above.
