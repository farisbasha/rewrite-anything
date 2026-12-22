#!/usr/bin/env bash
# Builds the React class-component original at its pinned commit. Usage: build-original.sh <out-dir>   (leaves the built app in <out-dir>)
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA: no install scripts.
# Needs node 22, npm, git. The original's own build (`react-scripts build`, react-scripts 1.1.1, webpack 3) runs on node 22.
#
# The repository has no lockfile: package-lock.original.json next to this script was resolved from its package.json ranges on
# 23 December 2026 (React 16.14.0, react-redux 5.1.2, react-router 4.3.1, react-scripts 1.1.1) and is copied in before `npm ci`.
# Two lines of the checkout are replaced, nothing else:
# - src/agent.js: the API root (the public demo API) points at the offline mock of the pair (WEB_PROOF_API);
# - public/index.html: the stylesheet //demo.productionready.io/main.css answers 404; it points at /main.css, the copy kept in
#   assets/main.css (the same file as packs/angularjs-to-react/examples/conduit/assets/main.css, sha256 checked below), served
#   from the root of the built folder. The path is absolute: the app uses browser history (/article/<slug>, /@<user>).
set -euo pipefail
REPO=https://github.com/gothinkster/react-redux-realworld-example-app   # MIT, LICENSE.md at the pin, see ../LICENSE.md
PIN=ee72eba4056392c95a27bc48d385d3f54ba38a18
CSS_SHA256=173e454a97320144c76aa911116c5b4fc634fa0b4dd9471d32803da3a795cf45
here="$(cd "$(dirname "$0")" && pwd)"
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"
api="${WEB_PROOF_API:-http://127.0.0.1:18095}"
sha256() { if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }

[ -d "$src/.git" ] || git clone -q "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"
test "$(sha256 "$here/assets/main.css")" = "$CSS_SHA256"

sed -i.bak "s#https://conduit.productionready.io/api#$api/api#" "$src/src/agent.js"
grep -q "const API_ROOT = '$api/api';" "$src/src/agent.js"
sed -i.bak 's#href="//demo.productionready.io/main.css"#href="/main.css"#' "$src/public/index.html"
grep -q 'href="/main.css"' "$src/public/index.html"
rm -f "$src/src/agent.js.bak" "$src/public/index.html.bak"

cp "$here/package-lock.original.json" "$src/package-lock.json"
(cd "$src" && npm ci --silent --ignore-scripts --no-audit --no-fund >/dev/null && npm run build --silent >/dev/null)
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/build/." "$out/" && cp "$here/assets/main.css" "$out/main.css"
