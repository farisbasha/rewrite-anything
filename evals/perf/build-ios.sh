#!/bin/sh
# Builds the two iOS apps of one pair for a SIMULATOR perf run (arm64 simulator slice, Release-equivalent).
#   original: the Expo prebuild's Xcode workspace, configuration Release, -sdk iphonesimulator, unsigned
#   port:     the SwiftUI sources with swiftc -O (whole module), the same way the example's build.sh does with -Onone
# Outputs (in $OUT): original/<Name>.app, port/<Module>.app, build-env.txt
#
# Usage: build-ios.sh <expo-project-dir> <swiftui-example-dir> <out-dir> [min-ios]
#   <expo-project-dir>     the original after `npm ci && npx expo prebuild -p ios --no-install` (ios.bundleIdentifier set)
#   <swiftui-example-dir>  for example examples/streakly-swiftui (read only; Sources/*.swift and Info.plist)
#   min-ios                deployment target of the port, default 18.0 (must not be above the simulator runtime)
# SWIFT_OPT=-Osize builds the port optimised for size instead of speed.
set -eu
EXPO=$(cd "$1" && pwd); PORT_SRC=$(cd "$2" && pwd); mkdir -p "$3"; OUT=$(cd "$3" && pwd)
MIN_IOS=${4:-18.0}
OPT=${SWIFT_OPT:--O}

# 1. The original
(cd "$EXPO/ios" && pod install >/dev/null)
WS=$(ls -d "$EXPO"/ios/*.xcworkspace | head -1); SCHEME=$(basename "$WS" .xcworkspace)
xcodebuild -quiet -workspace "$WS" -scheme "$SCHEME" -configuration Release -sdk iphonesimulator -arch arm64 \
  -derivedDataPath "$OUT/dd" CODE_SIGNING_ALLOWED=NO COMPILER_INDEX_STORE_ENABLE=NO build
rm -rf "$OUT/original" && mkdir -p "$OUT/original"
cp -R "$OUT/dd/Build/Products/Release-iphonesimulator/$SCHEME.app" "$OUT/original/"

# 2. The port
MODULE=$(sed -n 's/.*-module-name \([A-Za-z0-9_]*\).*/\1/p' "$PORT_SRC/build.sh" | head -1)
APP="$OUT/port/$MODULE.app"
rm -rf "$OUT/port" && mkdir -p "$APP"
xcrun -sdk iphonesimulator swiftc -target "arm64-apple-ios$MIN_IOS-simulator" -parse-as-library "$OPT" -wmo \
  -module-name "$MODULE" "$PORT_SRC"/Sources/*.swift -o "$APP/$MODULE"
sed "s#<key>MinimumOSVersion</key><string>[0-9.]*</string>#<key>MinimumOSVersion</key><string>$MIN_IOS</string>#" \
  "$PORT_SRC/Info.plist" > "$APP/Info.plist"
[ -d "$PORT_SRC/Resources" ] && cp -R "$PORT_SRC/Resources/." "$APP/"
codesign -s - --force "$APP" >/dev/null 2>&1 || true

{
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "host: $(sysctl -n machdep.cpu.brand_string), macOS $(sw_vers -productVersion)"
  echo "xcode: $(xcodebuild -version | head -1)"
  echo "original: Release, iphonesimulator arm64, deployment target $(grep -o '"ios.deploymentTarget": *"[^"]*"' "$EXPO/ios/Podfile.properties.json" 2>/dev/null || echo 'Podfile default')"
  echo "port: swiftc $OPT -wmo, arm64-apple-ios$MIN_IOS-simulator"
  echo "original source: $(git -C "$EXPO" rev-parse HEAD 2>/dev/null || echo unknown)"
} > "$OUT/build-env.txt"
rm -rf "$OUT/dd"
echo "built: $OUT/original $APP"
