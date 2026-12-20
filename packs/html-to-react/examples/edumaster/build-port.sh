#!/usr/bin/env bash
# Builds the React port. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built site in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own npm scripts. The script comes
# from the judge checkout, never from the port. The photographs are not in this repository: they are copied from the original at
# its pinned commit (build-original.sh, the same files the original serves) to the same addresses (asset.02).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
(
  cd "$src"
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f package-lock.json && npm install --silent --no-audit --no-fund
  else
    npm ci --silent
  fi
  npm run build --silent
)
orig="$out.original"
"$here/build-original.sh" "$orig"
rm -rf "$out" && mkdir -p "$out/pages" && cp -R "$src/dist/." "$out/"
cp -R "$orig/Images" "$out/Images"
cp "$orig/pages/library.png" "$out/pages/library.png"
rm -rf "$orig" "$orig.src"
