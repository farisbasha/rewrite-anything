#!/usr/bin/env bash
# Builds the Remix 2 original (remix-run/indie-stack, MIT) at its pinned commit. Usage: build-original.sh <out-dir>
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA; no install scripts.
# Needs node 22 (22.13 or later, for node:sqlite in start-original.sh), npm and git. Leaves in <out-dir> the application as it
# runs: build/ (the server bundle of the classic compiler), public/ (the browser bundle), node_modules/, prisma/, package.json.
#
# The repository has no lockfile and asks for "@remix-run/*": "*": package-lock.original.json next to this script was resolved
# from its own package.json on 23 December 2026 (every @remix-run package 2.17.5, React 18.3.1, Prisma 5.22.0) and is copied in
# before `npm ci`. One recorded change to the checkout, nothing else: app/routes/_index.tsx hot-links 13 pictures from
# user-images.githubusercontent.com; apply-placeholders.sh points them at the committed neutral pictures (same names and sizes).
set -euo pipefail
REPO=https://github.com/remix-run/indie-stack   # MIT, LICENSE.md at the pin, see ../LICENSE.md
PIN=82002859ab6a643d132aefc8444a9042b66f4b79
here="$(cd "$(dirname "$0")" && pwd)"
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"

[ -d "$src/.git" ] || git clone -q "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
git -C "$src" clean -q -fdx
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"

"$here/apply-placeholders.sh" "$src/app/routes/_index.tsx" "$src/public"
cp "$here/package-lock.original.json" "$src/package-lock.json"
(
  cd "$src"
  CYPRESS_INSTALL_BINARY=0 npm ci --silent --ignore-scripts --no-audit --no-fund >/dev/null
  npx prisma generate >/dev/null
  npm run build --silent >/dev/null
)
rm -rf "$out" && mkdir -p "$out"
cp -R "$src/build" "$src/public" "$src/node_modules" "$src/prisma" "$src/package.json" "$out/"
echo "original: remix-run/indie-stack at $PIN, classic compiler, @remix-run 2.17.5" > "$out/README.txt"
