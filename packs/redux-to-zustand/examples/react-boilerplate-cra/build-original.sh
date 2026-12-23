#!/usr/bin/env bash
# Builds the Redux original at its pinned commit. Usage: build-original.sh <out-dir>   (leaves the built app in <out-dir>)
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA: no install scripts.
# The original is the React Boilerplate CRA template: React 18.2, Redux Toolkit 1.8 slices injected with redux-injectors, one
# redux-saga saga, react-redux 7.2 hooks, Create React App 5. It is installed from its own yarn.lock with Yarn 1 and built with
# react-scripts under the runner's node (22).
# One line of the checkout changes: the GitHub API address in the repository form's saga points at WEB_PROOF_API (the mock API).
# One address of the built index.html changes: the Google Fonts stylesheet is served from a local copy (offline/README.md).
set -euo pipefail
REPO=https://github.com/react-boilerplate/react-boilerplate-cra-template   # MIT, LICENSE at the pin
PIN=535c85448e4fba15a3099dcd079fabf554050329
here="$(cd "$(dirname "$0")" && pwd)"
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"
export WEB_PROOF_API="${WEB_PROOF_API:-http://127.0.0.1:18095}"
[ -d "$src/.git" ] || git clone -q "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"

# the one source change: the API address
saga="$src/src/app/pages/HomePage/Features/GithubRepoForm/slice/saga.ts"
grep -q 'https://api.github.com/users/${username}/repos?type=all&sort=updated' "$saga"
node -e 'const fs=require("fs"),f=process.argv[1];fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace("https://api.github.com/users/",process.argv[2]+"/users/"))' "$saga" "$WEB_PROOF_API"

(cd "$src" && npx --yes yarn@1.22.22 install --frozen-lockfile --ignore-scripts --non-interactive --silent >/dev/null)
# CI=false: react-scripts turns lint warnings into errors when CI is set, and the original has warnings upstream
(cd "$src" && CI=false GENERATE_SOURCEMAP=false NODE_ENV=production node node_modules/react-scripts/bin/react-scripts.js build >/dev/null)
git -C "$src" checkout -q -- "$saga"
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/build/." "$out/"
"$here/offline/apply.sh" "$out"
