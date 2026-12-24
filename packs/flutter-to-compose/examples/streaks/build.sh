#!/bin/sh
# Builds the Compose port as a Release APK in capture mode (-PrwaProof, see MAPPING.md) for the hosted emulator.
set -eu
cd "$(dirname "$0")"
# RWA_DEFECT=<id> plants one defect of defect-patches.json (the planted-defect proof, scripts/android-defects.sh); empty restores the source
node ../../../../scripts/android-defect-patch.mjs defect-patches.json "${RWA_DEFECT:-}"
./gradlew assembleRelease -PrwaProof --no-daemon -q
