# Native perf: an Expo app and its two native ports

Size, cold start and memory of one Expo app (the original) next to its Jetpack Compose port and its SwiftUI port,
built and measured the same way on both sides. Scripts and raw results live here; nothing is published from this
folder. The first pair is Streakly ([`examples/streakly-compose`](../../examples/streakly-compose),
[`examples/streakly-swiftui`](../../examples/streakly-swiftui)); a new pair (for example the Flutter port) is one
more folder under `pairs/`.

Results of each run: [`results/`](results/) (one folder per run: raw per-launch JSON and CSV, a `SUMMARY.md` with the
method, build settings, device and the median and spread).

## Scripts

| Script | What it does | Where it runs |
| --- | --- | --- |
| `build-android.sh <expo> <compose> <out>` | Release APK and AAB of both apps: arm64-v8a only, not debuggable, debug-signed, R8 on, resource shrinking off (`SHRINK_RES=true` turns it on for both), application id suffix `.perf` | a machine with JDK 17 + Android SDK, or the `Native perf` workflow |
| `build-ios.sh <expo> <swiftui> <out> [min-ios]` | Release simulator build of the original (`xcodebuild -configuration Release`), the port with `swiftc -O -wmo` (`SWIFT_OPT=-Osize` for size) | macOS with Xcode |
| `size.mjs` | APK size and what it is made of, bundletool download size for an arm64 device spec; `.app` size on disk | anywhere |
| `measure-android.mjs` | Cold start (`am start -S -W` TotalTime), time to settled content (frame stats), PSS, alternating order, per ART compile mode; screencap cross-check | next to `adb` |
| `measure-ios.mjs` | Launch to settled screen (screenshot polling) and physical footprint on a booted simulator, alternating order | macOS with a simulator |
| `summarize.mjs` | Median, min, p25, p75, max per app and metric | anywhere |

```sh
# Android, on a phone (APKs from the Native perf workflow artifact or build-android.sh)
ANDROID_SERIAL=<serial> node evals/perf/measure-android.mjs --apps <out>/android.json --out evals/perf/results/<run>/android --runs 20
# iOS, on a booted simulator
node evals/perf/measure-ios.mjs --udid <udid> --apps <out>/ios.json --out evals/perf/results/<run>/ios --runs 20
node evals/perf/summarize.mjs evals/perf/results/<run>/*/runs.json
```

## Method

- **Same build settings on both sides.** Release, not debuggable. Android: one ABI (arm64-v8a), R8 on for both (what
  `expo prebuild` writes for SDK 58), resource shrinking the same on both. Never a universal APK against a split one.
  The proof builds in `examples/` are debuggable (so a seed can be written with `run-as`); these are not, so both apps
  start with no data (the empty Today screen).
- **Cold start, Android.** `am start -S -W` kills the process and reports TotalTime: start of the launch to the first
  frame of the activity window. For React Native that frame can come before the real content, so the script also
  takes the app's own frame stats (`dumpsys gfxinfo <pkg> framestats`) after a settle window and measures from the
  launch (`ActivityTaskManager` START line, `logcat -v monotonic`) to the last frame the app drew: the time the screen
  stopped changing. A screencap poll on a few extra launches cross-checks it (coarser, one screencap per step).
- **ART state.** Each series pins the compile state for both apps with `cmd package compile -m <mode> -f`
  (`verify`: no AOT code, like a fresh sideload; `speed-profile`: AOT for whatever profile the app has). The first
  launch after each compile is discarded.
- **Order.** Run *i* launches the apps rotated by *i*, so slow drift on the device lands on every app the same.
- **Memory.** Android: TOTAL PSS from `dumpsys meminfo` at the end of the settle window. iOS: physical footprint from
  `vmmap --summary` of the simulator process.
- **iOS is a simulator.** The simulator runs the iOS userland on the Mac's CPU. Its numbers rank two builds on the
  same Mac; they are not iPhone timings.

## What this does not show

- One app, one screen (the first one, with no data), one phone, one simulator. Not other apps, screens or devices.
- Warm and hot starts, scrolling, frame pacing, battery, network: not measured.
- Simulator timings are not iPhone timings; an iPhone run is an owner step (below).
- The App Store and Play download sizes are not exactly these: the store recompresses and (iOS) thins and encrypts.
  The bundletool number is what Play would serve the arm64 device spec in `pairs/`.
- The original is the app as its author shipped it, prebuilt with Expo's defaults; a tuned Expo build can be smaller
  and faster. The "after tuning" runs (when present) say exactly what was changed on each side.

## Owner step: iPhone run

On a Mac with the iPhone connected and a signing team set up:

```sh
# original: in the Expo project after `npx expo prebuild -p ios`
xcodebuild -workspace ios/Streakly.xcworkspace -scheme Streakly -configuration Release -destination 'generic/platform=iOS' \
  -derivedDataPath build DEVELOPMENT_TEAM=<team> CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates build
xcrun devicectl device install app --device <udid> build/Build/Products/Release-iphoneos/Streakly.app
# port: an Xcode project for examples/streakly-swiftui (XcodeGen, project.yml), Release, the same team; then
xcrun devicectl device process launch --device <udid> --terminate-existing <bundle-id>   # 20 times each, alternating
# time to first frame: Instruments, App Launch template (xcrun xctrace record --template 'App Launch' --device <udid> --launch -- <app>)
```
