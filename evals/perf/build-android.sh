#!/bin/sh
# Builds the two Android apps of one pair for the perf run, with the same settings on both sides:
#   Release, NOT debuggable, debug-signed (installs with adb), arm64-v8a only, R8 on, resource shrinking off (default).
# R8 on + resource shrinking off is what `expo prebuild` writes for Expo SDK 58 (gradle.properties:
# android.enableMinifyInReleaseBuilds=true, no android.enableShrinkResourcesInReleaseBuilds). The Compose port is
# built from a copy whose release block is rewritten to the same settings; the example in examples/ is not changed.
# Both get the application id suffix ".perf" (".perf.tuned" with SHRINK_RES=true), so they install next to (never over) a copy of either app already on
# the device and can be removed afterwards without touching anything else.
# Outputs (in $OUT): original.apk, original.aab, port.apk, port.aab, build-env.txt
#
# SHRINK_RES=true turns resource shrinking on for both apps (the "after tuning" build); R8 runs in full mode on both
# either way (the default since Android Gradle Plugin 8.0).
#
# Usage: build-android.sh <expo-project-dir> <compose-project-dir> <out-dir>
#   <expo-project-dir>   the original after `npm ci && npx expo prebuild -p android --no-install`
#   <compose-project-dir> for example examples/streakly-compose (copied, never edited in place)
# Needs JAVA_HOME (JDK 17+) and ANDROID_HOME. Heavy (an Expo Release build is 20-60 minutes cold).
set -eu
EXPO=$(cd "$1" && pwd); PORT_SRC=$(cd "$2" && pwd); mkdir -p "$3"; OUT=$(cd "$3" && pwd)
ABI=arm64-v8a
SHRINK_RES=${SHRINK_RES:-false}
# the tuned build gets its own id, so straight and tuned builds can be installed and measured side by side
if [ "$SHRINK_RES" = true ]; then SUFFIX=.perf.tuned; else SUFFIX=.perf; fi
GRADLE_FLAGS="--no-daemon --max-workers=2 -q"

# 1. The original: the prebuild's own Release type; only the ABI list is narrowed and debuggable forced off.
INIT="$OUT/not-debuggable.gradle"
cat > "$INIT" <<G
allprojects {
    afterEvaluate { p ->
        if (p.plugins.hasPlugin("com.android.application")) {
            p.android.buildTypes.release.debuggable = false
            p.android.buildTypes.release.applicationIdSuffix = "$SUFFIX"
        }
    }
}
G
(cd "$EXPO/android" && ./gradlew --init-script "$INIT" assembleRelease bundleRelease $GRADLE_FLAGS \
  -PreactNativeArchitectures=$ABI -Pandroid.enableMinifyInReleaseBuilds=true \
  -Pandroid.enableShrinkResourcesInReleaseBuilds=$SHRINK_RES)
cp "$EXPO/android/app/build/outputs/apk/release/app-release.apk" "$OUT/original.apk"
cp "$EXPO/android/app/build/outputs/bundle/release/app-release.aab" "$OUT/original.aab"

# 2. The port: a copy with the release block rewritten (R8 on with the default optimize rules, no resource
# shrinking, not debuggable). abiFilters only matter if the port has native libraries.
PORT="$OUT/port-src"
rm -rf "$PORT" && mkdir -p "$PORT"
(cd "$PORT_SRC" && tar cf - --exclude ./build --exclude ./app/build --exclude ./.gradle --exclude ./proof \
  --exclude ./proof-emulator --exclude ./proof-hosted-emulator --exclude ./defects-runs .) | (cd "$PORT" && tar xf -)
node -e '
const fs = require("fs"); const f = process.argv[1]; let s = fs.readFileSync(f, "utf8");
const block = /release \{[\s\S]*?\n        \}/;
if (!block.test(s)) { console.error("no release block in " + f); process.exit(1); }
s = s.replace(block, `release {
            isMinifyEnabled = true
            isShrinkResources = '$SHRINK_RES'
            isDebuggable = false
            applicationIdSuffix = "'$SUFFIX'"
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("debug")
            ndk { abiFilters += listOf("'$ABI'") }
        }`);
fs.writeFileSync(f, s);' "$PORT/app/build.gradle.kts"
(cd "$PORT" && ./gradlew assembleRelease bundleRelease $GRADLE_FLAGS)
cp "$PORT/app/build/outputs/apk/release/app-release.apk" "$OUT/port.apk"
cp "$PORT/app/build/outputs/bundle/release/app-release.aab" "$OUT/port.aab"

{
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "host: $(uname -sm)"
  echo "java: $("$JAVA_HOME/bin/java" -version 2>&1 | grep -i version | head -1)"
  echo "abi: $ABI"; echo "r8: on (both)"; echo "resource shrinking: $SHRINK_RES (both)"; echo "debuggable: false (both)"
  echo "original source: $(git -C "$EXPO" rev-parse HEAD 2>/dev/null || echo unknown)"
  echo "port release block:"; sed -n '/release {/,/^        }/p' "$PORT/app/build.gradle.kts"
} > "$OUT/build-env.txt"
echo "built: $OUT/original.apk $OUT/port.apk"
