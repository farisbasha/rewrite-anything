#!/bin/sh
# Builds the Flutter Release APK. The repository keeps only lib/, assets/, pubspec.yaml and a small Android overlay; `flutter create`
# generates the rest. Build on a hosted runner (android-proof.yml builds it with FLUTTER_TARGET_PLATFORM=android-x64), not on a laptop.
# RWA_DEFECT=<id> builds one planted defect of defects.json (a Dart define); the faithful build has none. A defect build, and the
# build after it, never reuse an earlier APK.
set -eu
cd "$(dirname "$0")"
APK=build/app/outputs/flutter-apk/app-release.apk
if [ -n "${RWA_DEFECT:-}" ]; then REBUILD=1; mkdir -p build && touch build/.rwa-defect-built
elif [ -f build/.rwa-defect-built ]; then REBUILD=1; rm -f build/.rwa-defect-built; fi
[ -f "$APK" ] && [ -z "${REBUILD:-}" ] && { echo "$APK exists (REBUILD=1 to rebuild)"; exit 0; }
[ -d android ] || flutter create --platforms=android --org dev.rewriteanything --project-name minimaltodo_flutter --no-overwrite . >/dev/null
cp -R android-overlay/. android/
# flutter create writes a sample test for another app
rm -f test/widget_test.dart
flutter pub get
flutter analyze --no-fatal-infos --no-fatal-warnings
flutter build apk --release --target-platform "${FLUTTER_TARGET_PLATFORM:-android-arm64}" --dart-define=RWA_DEFECT="${RWA_DEFECT:-}" --dart-define=RWA_DIAG="${RWA_DIAG:-}" \
  || echo "flutter build exit $?"
if [ ! -f "$APK" ]; then
  F=$(find build -name '*.apk' -path '*release*' 2>/dev/null | head -1)
  if [ -n "$F" ]; then mkdir -p "$(dirname "$APK")" && cp "$F" "$APK"; else exit 1; fi
fi
