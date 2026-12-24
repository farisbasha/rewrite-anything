#!/bin/sh
# Builds a Flutter original and its native port for the perf run, one platform at a time, with the same settings on both sides.
#   android: arm64-v8a Release APK (split per ABI) and AAB of the original (`flutter build`, AOT, icon tree shaking on) and of the
#            Compose port. Both: R8 on, resource shrinking $SHRINK_RES, not debuggable, debug-signed, application id suffix ".perf".
#   ios:     Release builds for an arm64 DEVICE, unsigned: the original with `flutter build ios --release --no-codesign` (AOT,
#            icon tree shaking on) and the SwiftUI port with `swiftc -O -wmo` for iphoneos. Flutter has no Release build for the
#            simulator (simulator apps are debug, JIT), so iOS is measured as device builds and only for size.
# The original is cloned at the pinned commit and changed in a scratch copy only: the one-line Cupertino import Flutter 3.50 needs to
# compile it (the first hunk of examples/streaks-expo/original/original.patch), then `flutter create` for the platform folder. None of
# the proof instrumentation (route hook, semantics always on, deep links, capture mode) is applied, and the ports are built without
# their capture mode, so both sides are the plain product build. The port sources are copied, never edited in place.
# Outputs (in $OUT): android: original.apk original.aab port.apk port.aab build-env.txt
#                    ios:     original/Runner.app port/<Module>.app build-env.txt
#
# Usage: build-flutter.sh android|ios <port-dir> <out-dir>
#   <port-dir>  android: a Gradle project such as packs/flutter-to-compose/examples/streaks
#               ios:     a swiftc example such as packs/flutter-to-swiftui/examples/streaks (Sources/*.swift, Info.plist, build.sh)
# Env: SOURCE_REPO, SOURCE_SHA (the original), PROJECT_NAME (flutter create name, default streaks_habits), SHRINK_RES (default false),
#      MIN_IOS (deployment target of the port, default 26.0). Needs flutter on PATH; android: JAVA_HOME and ANDROID_HOME; ios: Xcode.
set -eu
PLATFORM=$1; PORT_SRC=$(cd "$2" && pwd); mkdir -p "$3"; OUT=$(cd "$3" && pwd)
SHRINK_RES=${SHRINK_RES:-false}
NAME=${PROJECT_NAME:-streaks_habits}
MIN_IOS=${MIN_IOS:-26.0}
ABI=arm64-v8a

# 1. The original at the pinned commit, built-compatible, with the platform folder from `flutter create`
SRC="$OUT/original-src"
rm -rf "$SRC" && git clone -q "$SOURCE_REPO" "$SRC" && git -C "$SRC" checkout -q "$SOURCE_SHA"
cd "$SRC"
T=lib/core/theme.dart
grep -q "package:flutter/cupertino.dart" "$T" ||
  { printf "import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;\n" | cat - "$T" > "$T.new" && mv "$T.new" "$T"; }
rm -rf test
flutter create --platforms="$PLATFORM" --org dev.rewriteanything --project-name "$NAME" --no-overwrite . > /dev/null
flutter pub get > /dev/null

# rewrites the first `release { ... }` block (8-space closing brace) of a Gradle Kotlin file to the shared settings
release_block() {
  node -e '
const fs = require("fs"); const [f, body] = process.argv.slice(1); let s = fs.readFileSync(f, "utf8");
const block = /release \{[\s\S]*?\n        \}/;
if (!block.test(s)) { console.error("no release block in " + f); process.exit(1); }
fs.writeFileSync(f, s.replace(block, `release {\n${body}\n        }`));' "$1" "$2"
}
SHARED="            isMinifyEnabled = true
            isShrinkResources = $SHRINK_RES
            isDebuggable = false
            applicationIdSuffix = \".perf\"
            signingConfig = signingConfigs.getByName(\"debug\")"

if [ "$PLATFORM" = android ]; then
  # Flutter's Gradle plugin turns R8 and resource shrinking on for release by default (the `shrink` property); the app's own
  # release block is evaluated after the plugin, so the explicit values below are what the build uses. Its proguard files stay.
  release_block android/app/build.gradle.kts "$SHARED"
  flutter build apk --release --split-per-abi --target-platform android-arm64 --tree-shake-icons
  flutter build appbundle --release --target-platform android-arm64 --tree-shake-icons
  cp "build/app/outputs/flutter-apk/app-$ABI-release.apk" "$OUT/original.apk"
  cp build/app/outputs/bundle/release/app-release.aab "$OUT/original.aab"
  ORIG_MAPPING=$(ls build/app/outputs/mapping/release 2>/dev/null | tr '\n' ' ')

  # 2. The port: a copy with the release block rewritten to the same settings (plus the default optimize rules and the ABI list)
  PORT="$OUT/port-src"
  rm -rf "$PORT" && mkdir -p "$PORT"
  (cd "$PORT_SRC" && tar cf - --exclude ./build --exclude ./app/build --exclude ./.gradle --exclude ./proof .) | (cd "$PORT" && tar xf -)
  release_block "$PORT/app/build.gradle.kts" "$SHARED
            proguardFiles(getDefaultProguardFile(\"proguard-android-optimize.txt\"))
            ndk { abiFilters += listOf(\"$ABI\") }"
  (cd "$PORT" && ./gradlew assembleRelease bundleRelease --no-daemon --max-workers=2 -q)
  cp "$PORT/app/build/outputs/apk/release/app-release.apk" "$OUT/port.apk"
  cp "$PORT/app/build/outputs/bundle/release/app-release.aab" "$OUT/port.aab"
  PORT_MAPPING=$(ls "$PORT/app/build/outputs/mapping/release" 2>/dev/null | tr '\n' ' ')
  {
    echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "host: $(uname -sm)"
    echo "flutter: $(flutter --version 2>/dev/null | head -1)"
    echo "java: $("$JAVA_HOME/bin/java" -version 2>&1 | grep -i version | head -1)"
    echo "abi: $ABI"; echo "r8: on (both)"; echo "resource shrinking: $SHRINK_RES (both)"; echo "debuggable: false (both)"
    echo "original: flutter build apk --release --split-per-abi --target-platform android-arm64 --tree-shake-icons (and appbundle)"
    echo "original R8 outputs (mapping/release): ${ORIG_MAPPING:-none}"
    echo "port R8 outputs (mapping/release): ${PORT_MAPPING:-none}"
    echo "original source: $(git -C "$SRC" rev-parse HEAD)"
    echo "original release block:"; sed -n '/release {/,/^        }/p' "$SRC/android/app/build.gradle.kts"
    echo "original minSdk: $(grep -m1 'minSdk' "$SRC/android/app/build.gradle.kts" | sed 's/^ *//')"
    echo "port release block:"; sed -n '/release {/,/^        }/p' "$PORT/app/build.gradle.kts"
    echo "port minSdk: $(grep -m1 'minSdk' "$PORT/app/build.gradle.kts" | sed 's/^ *//')"
  } > "$OUT/build-env.txt"
  rm -rf "$PORT"
else
  flutter build ios --release --no-codesign --tree-shake-icons
  rm -rf "$OUT/original" && mkdir -p "$OUT/original"
  cp -R build/ios/iphoneos/Runner.app "$OUT/original/"

  # 2. The port, compiled for the device the same way its build.sh compiles for the simulator (with -O -wmo instead of -Onone)
  MODULE=$(sed -n 's/.*-module-name \([A-Za-z0-9_]*\).*/\1/p' "$PORT_SRC/build.sh" | head -1)
  APP="$OUT/port/$MODULE.app"
  rm -rf "$OUT/port" && mkdir -p "$APP"
  xcrun -sdk iphoneos swiftc -target "arm64-apple-ios$MIN_IOS" -parse-as-library -O -wmo \
    -module-name "$MODULE" "$PORT_SRC"/Sources/*.swift -o "$APP/$MODULE"
  sed -e "s#<key>MinimumOSVersion</key><string>[0-9.]*</string>#<key>MinimumOSVersion</key><string>$MIN_IOS</string>#" \
    -e "s#<string>iPhoneSimulator</string>#<string>iPhoneOS</string>#" "$PORT_SRC/Info.plist" > "$APP/Info.plist"
  [ -d "$PORT_SRC/Resources" ] && cp -R "$PORT_SRC/Resources/." "$APP/"
  {
    echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "host: $(sysctl -n machdep.cpu.brand_string), macOS $(sw_vers -productVersion)"
    echo "xcode: $(xcodebuild -version | head -1)"
    echo "flutter: $(flutter --version 2>/dev/null | head -1)"
    echo "original: flutter build ios --release --no-codesign --tree-shake-icons (arm64 device, AOT, unsigned)," \
      "deployment target $(grep -m1 'IPHONEOS_DEPLOYMENT_TARGET' ios/Runner.xcodeproj/project.pbxproj | sed 's/.*= //; s/;//')"
    echo "port: swiftc -O -wmo, arm64-apple-ios$MIN_IOS (device, unsigned)"
    echo "original source: $(git -C "$SRC" rev-parse HEAD)"
  } > "$OUT/build-env.txt"
fi
cd "$OUT" && rm -rf "$SRC"
echo "built ($PLATFORM): $(ls "$OUT")"
