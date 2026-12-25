# Proof

Recorded in the [proof ledger](../../../docs/proof-ledger.md): attested entry `flutter-to-compose/2026-12-24-51662331383`, the
ledger run [51662331383](https://github.com/farisbasha/rewrite-anything/actions/runs/51662331383) of `android-proof.yml` from `main`
(stack: Flutter 3.50.3, Compose BOM 2024.12.01, Kotlin 2.1.20). The status is computed from the ledger, never typed in `pack.yaml`.

## Result

Ledger run [51662331383](https://github.com/farisbasha/rewrite-anything/actions/runs/51662331383) of `android-proof.yml` from `main`, 24 Dec 2026, after the port changes of #1169 (the same numbers as branch run 51557511847):
hosted emulator (API 34 `google_apis` x86_64, Pixel 6 profile, 2.625 px/dp, light mode, first viewport). Original: Streaks
(lenivalestevao/flutter-habit-tracker at `1a7bcfa0`, Flutter 3.50.3), built by `examples/streaks-expo/original/build-original.sh`.
Port: [`examples/streaks`](../examples/streaks). Default thresholds (ink match ≥ 98.5 %, largest cluster ≤ 150 px², frames within 2 dp).

| Screen | Ink match | Largest cluster | Elements within 2 dp | Status |
|---|---|---|---|---|
| today | 98.85% | 0 px² | 17 of 17 | PASS |
| stats | 99.25% | 0 px² | 8 of 8 | PASS |
| habit | 98.97% | 0 px² | 8 of 8 | PASS |
| new | 98.98% | 33 px² | 23 of 23 | PASS |

Report (schema v0, the ledger entry's report): [`proof-report.v0.json`](proof-report.v0.json).

4 of 4 registered screens pass. Noise floor of the original: 100 % ink match between three captures of every screen, so the default
thresholds stand. The first full run scored 88.3 / 98.7 / 98.5 / 96.1 % (run 51521734652); what changed in between is in
[PORT-LOG.md](PORT-LOG.md). Planted defects: [DEFECTS.md](DEFECTS.md).

Reproduce:

```sh
gh workflow run android-proof.yml -f config=packs/flutter-to-compose/examples/streaks/rewrite-anything.config.json \
  -f from_framework=flutter -f to_framework=jetpack-compose \
  -f original_build='bash examples/streaks-expo/original/build-original.sh "$ORIG_OUT"' \
  -f source_repo=https://github.com/lenivalestevao/flutter-habit-tracker \
  -f source_sha=1a7bcfa0fa31cff26c418ca500bbabf6fb692652 -f env_prefix=ORIGINAL -f noise_floor=true
```

## Not covered

- Behaviour after the first paint: taps, toggling a habit, adding one, navigation between routes, the delete dialog and the
  animations (ring, check pop, 7-day bars, sheet and dialog transitions). The port has them (`examples/streaks/MAPPING.md`); no
  registered state shows them.
- Dark mode and the navigation rail at 840 dp and wider: ported, not compared (no dark or tablet capture is registered). The dark
  colour roles come from the same tonal-spot tables as the light ones and are not checked against pixels.
- Other font scales, other screen sizes and densities; a physical device.
- Scrolled content below the first viewport.
- Other Flutter or Compose versions than the ones named above.
- Several measured values are calibrated on this emulator at 2.625 px/dp (marked **calibrated** in `mappings/measured.md`).
