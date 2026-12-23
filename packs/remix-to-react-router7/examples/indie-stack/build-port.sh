#!/usr/bin/env bash
# Builds the React Router 7 port. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built app in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own npm scripts. The script comes
# from the judge checkout, never from the port. Leaves in <out-dir> the application as it runs: build/server, build/client,
# node_modules/, prisma/, package.json.
#
# The port is built from a copy, with the same one change build-original.sh makes to the original: the 13 hot-linked pictures of
# app/routes/_index.tsx point at the committed neutral pictures (apply-placeholders.sh), copied into public/ so that the build
# puts them in build/client. The port's lockfile is written by port-lockfile.mjs (the original's lockfile and a small delta, checked
# against the sha256 of the lockfile npm wrote for the port); the port, like the original, keeps no lockfile in its folder.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
work="$out.src"
export WEB_PROOF_API="${WEB_PROOF_API:-http://127.0.0.1:18095}"

rm -rf "$work" && mkdir -p "$work"
(cd "$src" && tar cf - --exclude node_modules --exclude build --exclude .react-router .) | (cd "$work" && tar xf -)
"$here/apply-placeholders.sh" "$work/app/routes/_index.tsx" "$work/public"
node "$here/port-lockfile.mjs" "$work/package-lock.json"
(
  cd "$work"
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f package-lock.json && CYPRESS_INSTALL_BINARY=0 npm install --silent --ignore-scripts --no-audit --no-fund >/dev/null
  else
    CYPRESS_INSTALL_BINARY=0 npm ci --silent --ignore-scripts --no-audit --no-fund >/dev/null
  fi
  npx prisma generate >/dev/null
  npm run build --silent >/dev/null
)
rm -rf "$out" && mkdir -p "$out"
cp -R "$work/build" "$work/node_modules" "$work/prisma" "$work/package.json" "$out/"
echo "port: React Router $(node -p "require('$work/node_modules/react-router/package.json').version") framework mode, Vite" > "$out/README.txt"
