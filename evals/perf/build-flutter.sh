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
# Gradle wrappers (the port's and the one `flutter create` writes) get a distributionSha256Sum from the table in pin_gradle; an
# unknown Gradle version fails the build. Settings that still differ between the sides are written as "differs:" lines in
# build-env.txt (Android Gradle Plugin and R8 versions, minSdk; on iOS the deployment targets and the Flutter template files).
# iOS: every Mach-O executable of both bundles (Runner, App, Flutter; the port's binary) is stripped with `strip -x` the same way.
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
flutter create --platforms="$PLATFORM" --org dev.rewriteanything --project-name "$NAME" --no-overwrite . > /dev/null
flutter pub get > /dev/null

# adds the sha256 of the wrapper's Gradle distribution (from services.gradle.org/distributions/<zip>.sha256) to a wrapper file
pin_gradle() {
  zip=$(sed -n 's#^distributionUrl=.*/\(gradle-[^/]*\.zip\)$#\1#p' "$1")
  case "$zip" in
    gradle-8.10.2-bin.zip) sum=31c55713e40233a8303827ceb42ca48a47267a0ad4bab9177123121e71524c26 ;;
    gradle-9.5.0-bin.zip) sum=553c78f50dafcd54d65b9a444649057857469edf836431389695608536d6b746 ;;
    gradle-9.5.0-all.zip) sum=a3c4ba4aca8f0075688b9c5b18939fd28e8cb4357c227da5c1d9f38343791439 ;;
    *) echo "no sha256 known for '$zip' ($1); add it to pin_gradle" >&2; exit 1 ;;
  esac
  grep -v '^distributionSha256Sum=' "$1" > "$1.new" && echo "distributionSha256Sum=$sum" >> "$1.new" && mv "$1.new" "$1"
  echo "$zip"
}
# the R8 release a build used, from the header of its mapping.txt
r8_version() { sed -n 's/^# compiler_version: //p' "$1/mapping.txt" 2>/dev/null | head -1; }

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
  ORIG_GRADLE=$(pin_gradle android/gradle/wrapper/gradle-wrapper.properties)
  flutter build apk --release --split-per-abi --target-platform android-arm64 --tree-shake-icons
  flutter build appbundle --release --target-platform android-arm64 --tree-shake-icons
  cp "build/app/outputs/flutter-apk/app-$ABI-release.apk" "$OUT/original.apk"
  cp build/app/outputs/bundle/release/app-release.aab "$OUT/original.aab"
  ORIG_MAPPING=$(ls build/app/outputs/mapping/release 2>/dev/null | tr '\n' ' ')
  ORIG_R8=$(r8_version build/app/outputs/mapping/release)

  # 2. The port: a copy with the release block rewritten to the same settings (plus the default optimize rules and the ABI list)
  PORT="$OUT/port-src"
  rm -rf "$PORT" && mkdir -p "$PORT"
  (cd "$PORT_SRC" && tar cf - --exclude ./build --exclude ./app/build --exclude ./.gradle --exclude ./proof .) | (cd "$PORT" && tar xf -)
  PORT_GRADLE=$(pin_gradle "$PORT/gradle/wrapper/gradle-wrapper.properties")
  release_block "$PORT/app/build.gradle.kts" "$SHARED
            proguardFiles(getDefaultProguardFile(\"proguard-android-optimize.txt\"))
            ndk { abiFilters += listOf(\"$ABI\") }"
  (cd "$PORT" && ./gradlew assembleRelease bundleRelease --no-daemon --max-workers=2 -q)
  cp "$PORT/app/build/outputs/apk/release/app-release.apk" "$OUT/port.apk"
  cp "$PORT/app/build/outputs/bundle/release/app-release.aab" "$OUT/port.aab"
  PORT_MAPPING=$(ls "$PORT/app/build/outputs/mapping/release" 2>/dev/null | tr '\n' ' ')
  PORT_R8=$(r8_version "$PORT/app/build/outputs/mapping/release")
  agp() { grep -h -o 'com.android.application"* *) *version *"[0-9.]*"' "$@" | grep -o '[0-9][0-9.]*' | head -1; }
  ORIG_AGP=$(agp "$SRC/android/settings.gradle.kts" "$SRC/android/build.gradle.kts" 2>/dev/null || true)
  PORT_AGP=$(agp "$PORT/build.gradle.kts" "$PORT/settings.gradle.kts" 2>/dev/null || true)
  ORIG_MINSDK=$(grep -m1 'minSdk' "$SRC/android/app/build.gradle.kts" | sed 's/^ *//')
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
    echo "differs: Android Gradle Plugin original ${ORIG_AGP:-?} (Gradle $ORIG_GRADLE), port ${PORT_AGP:-?} (Gradle $PORT_GRADLE)"
    echo "differs: R8 original ${ORIG_R8:-?}, port ${PORT_R8:-?}"
    echo "differs: minSdk original $ORIG_MINSDK, port $(grep -m1 'minSdk' "$PORT/app/build.gradle.kts" | sed 's/^ *//')"
    echo "original release block:"; sed -n '/release {/,/^        }/p' "$SRC/android/app/build.gradle.kts"
    echo "original minSdk: $ORIG_MINSDK (flutter.minSdkVersion is Flutter's default)"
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
  # the same strip on both sides: local symbols out of every Mach-O executable (both bundles are unsigned)
  for f in "$OUT/original/Runner.app/Runner" "$OUT"/original/Runner.app/Frameworks/*.framework/* "$APP/$MODULE"; do
    if [ -f "$f" ] && file -b "$f" | grep -q Mach-O; then xcrun strip -x "$f"; echo "stripped: ${f#"$OUT"/}"; fi
  done
  ORIG_TARGET=$(grep -m1 'IPHONEOS_DEPLOYMENT_TARGET' ios/Runner.xcodeproj/project.pbxproj | sed 's/.*= //; s/;//')
  {
    echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "host: $(sysctl -n machdep.cpu.brand_string), macOS $(sw_vers -productVersion)"
    echo "xcode: $(xcodebuild -version | head -1)"
    echo "flutter: $(flutter --version 2>/dev/null | head -1)"
    echo "original: flutter build ios --release --no-codesign --tree-shake-icons (arm64 device, AOT, unsigned)"
    echo "port: swiftc -O -wmo, arm64-apple-ios$MIN_IOS (device, unsigned)"
    echo "both: executables stripped with strip -x"
    echo "differs: deployment target original $ORIG_TARGET, port $MIN_IOS"
    echo "differs: the original's Runner.app carries the flutter create template files (Assets.car, LaunchScreen and Main storyboards); the port has none"
    echo "original source: $(git -C "$SRC" rev-parse HEAD)"
  } > "$OUT/build-env.txt"
fi
cd "$OUT" && rm -rf "$SRC"
echo "built ($PLATFORM): $(ls "$OUT")"
