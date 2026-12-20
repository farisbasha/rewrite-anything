#!/usr/bin/env bash
# SCOUT ONLY (never merged): builds the ORIGINAL in the port's slot, so the hosted run compares the original with itself.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
# RWA_FRESH is ignored here
"$here/build-original.sh" "$out"
