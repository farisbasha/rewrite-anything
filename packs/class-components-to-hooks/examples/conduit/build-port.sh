#!/usr/bin/env bash
# Builds the hooks port. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built app in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own npm scripts. The script comes
# from the judge checkout, never from the port. The port keeps the original's toolchain (react-scripts 1.1.1) and dependencies:
# its package.json is the original's, and its lockfile is package-lock.original.json of this folder, copied in here (one copy
# in the pack instead of two). The API root is the build-time variable REACT_APP_API_ROOT, the stylesheet the original's copy.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
export REACT_APP_API_ROOT="${WEB_PROOF_API:-http://127.0.0.1:18095}/api"
(
  cd "$src"
  cp "$here/package-lock.original.json" package-lock.json
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f package-lock.json && npm install --silent --ignore-scripts --no-audit --no-fund
  else
    npm ci --silent --ignore-scripts --no-audit --no-fund
  fi
  npm run build --silent >/dev/null
)
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/build/." "$out/" && cp "$here/assets/main.css" "$out/main.css"
