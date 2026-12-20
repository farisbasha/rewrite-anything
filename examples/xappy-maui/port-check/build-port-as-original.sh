#!/usr/bin/env bash
# Launch check (contrib.pack-app.05): builds the PORT as the "original" of android-proof.yml, so the port runs against
# itself and the original is neither built nor captured. Leaves $ORIG_OUT/original.apk.
set -euo pipefail
: "${ORIG_OUT:?set ORIG_OUT}"
HERE="$(cd "$(dirname "$0")" && pwd)"
bash "$HERE/../build.sh"
mkdir -p "$ORIG_OUT"
cp "$HERE/../app/bin/Release/net10.0-android/android-x64/dev.rewriteanything.xappy_maui-Signed.apk" "$ORIG_OUT/original.apk"
