#!/usr/bin/env bash
# The port's launch check (harness/contrib/pack-app.md, contrib.pack-app.05): android-proof.yml is dispatched with launch.config.json,
# whose "original" is the port itself, and with this script as original_build. No original is built or captured; the run opens every
# registered route in the port only. Result: LAUNCH.md.
set -euo pipefail
: "${ORIG_OUT:?set ORIG_OUT}"
HERE="$(cd "$(dirname "$0")" && pwd)"
FLUTTER_TARGET_PLATFORM=android-x64 REBUILD=1 "$HERE/build.sh"
mkdir -p "$ORIG_OUT"
cp "$HERE/build/app/outputs/flutter-apk/app-release.apk" "$ORIG_OUT/original.apk"
