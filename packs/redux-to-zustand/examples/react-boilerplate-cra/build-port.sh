#!/usr/bin/env bash
# Builds the Zustand port. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built app in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own npm scripts. The script comes
# from the judge checkout, never from the port. The port keeps the original's toolchain (Create React App 5, Yarn 1): its
# package.json is the original's with the Redux packages replaced by zustand, its yarn.lock the original's with the same change.
# The same one-line change as build-original.sh: the GitHub API address (now in the repository form's store) points at
# WEB_PROOF_API; the same local font stylesheet (offline/apply.sh).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
export WEB_PROOF_API="${WEB_PROOF_API:-http://127.0.0.1:18095}"
# the original's images and icons, fetched at its pin and checked by sha256 (port-assets.sha256)
"$here/fetch-assets.sh" "$src"
store="$src/src/app/pages/HomePage/Features/GithubRepoForm/slice/index.ts"
grep -q 'https://api.github.com/users/${username}/repos?type=all&sort=updated' "$store"
cp "$store" "$store.orig"
trap 'mv "$store.orig" "$store"' EXIT
node -e 'const fs=require("fs"),f=process.argv[1];fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace("https://api.github.com/users/",process.argv[2]+"/users/"))' "$store" "$WEB_PROOF_API"
(
  cd "$src"
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f yarn.lock && npx --yes yarn@1.22.22 install --ignore-scripts --non-interactive --silent >/dev/null
  else
    npx --yes yarn@1.22.22 install --frozen-lockfile --ignore-scripts --non-interactive --silent >/dev/null
  fi
  # CI=false: react-scripts turns lint warnings into errors when CI is set (the original is built the same way)
  CI=false GENERATE_SOURCEMAP=false NODE_ENV=production node node_modules/react-scripts/bin/react-scripts.js build >/dev/null
)
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/build/." "$out/"
"$here/offline/apply.sh" "$out"
