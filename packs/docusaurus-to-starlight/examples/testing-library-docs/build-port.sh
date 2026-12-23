#!/usr/bin/env bash
# Builds the Starlight port as static files. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built site in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own npm scripts. The script comes
# from the judge checkout, never from the port.
# The content (docs/, blog/, static/, sidebars.js and the users list of docusaurus.config.js) is the original's, taken from the
# pinned original at build time with its history, as a real move keeps its content folder and its git history; the port's own
# scripts/convert.mjs converts it. Nothing built by Docusaurus is read.
set -euo pipefail
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
REPO=https://github.com/testing-library/testing-library-docs   # MIT, see ../LICENSE.md
PIN=1f73e6ed196041116d5b924a375651c3c0344c5f
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
git clone -q --filter=blob:none "$REPO" "$work/original"
git -C "$work/original" checkout -q -f "$PIN"
export ORIGINAL="$work/original" ASTRO_TELEMETRY_DISABLED=1 TZ=UTC
(
  cd "$src"
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f package-lock.json && npm install --silent --no-audit --no-fund
  else
    npm ci --silent --no-audit --no-fund
  fi
  npm run build --silent
)
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/dist/." "$out/"
