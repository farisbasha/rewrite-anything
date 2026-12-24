#!/bin/sh
# Compiles the SwiftUI sources straight into a simulator .app (no Xcode project). The target follows the host architecture.
# RWA_PROOF (on unless RWA_PROOF=0) is the capture mode of MAPPING.md: a steady caret on the New habit sheet.
set -e
cd "$(dirname "$0")"
# RWA_DEFECT=<id> plants one defect of defect-patches.json (the planted-defect proof, scripts/ios-defects.sh); empty restores the source
node ../../../../scripts/android-defect-patch.mjs defect-patches.json "${RWA_DEFECT:-}"
OUT=build/StreaksSwiftUI.app
FLAGS=""; [ "${RWA_PROOF:-1}" = "1" ] && FLAGS="-D RWA_PROOF"
rm -rf "$OUT" && mkdir -p "$OUT"
xcrun -sdk iphonesimulator swiftc -target "$(uname -m)-apple-ios26.0-simulator" -parse-as-library -Onone $FLAGS \
  -module-name StreaksSwiftUI Sources/*.swift -o "$OUT/StreaksSwiftUI"
cp Info.plist "$OUT/Info.plist"
codesign -s - --force "$OUT" >/dev/null 2>&1 || true
