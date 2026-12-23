#!/usr/bin/env bash
# Builds the Docusaurus 2 original (testing-library/testing-library-docs, MIT) at its pinned commit.
# Usage: build-original.sh <out-dir>   (leaves the built static site in <out-dir>)
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA: no install scripts.
# The clone keeps the history (commits and trees, no old file contents): every docs page prints "Last updated on <date> by
# <author>" from `git log` of its file (showLastUpdateTime, showLastUpdateAuthor). Nothing in the checkout is changed.
set -euo pipefail
REPO=https://github.com/testing-library/testing-library-docs   # MIT, LICENSE at the pin, see ../LICENSE.md
PIN=1f73e6ed196041116d5b924a375651c3c0344c5f
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"
[ -d "$src/.git" ] || git clone -q --filter=blob:none "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
git -C "$src" clean -q -fdx
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"
(
  cd "$src"
  npm ci --silent --ignore-scripts --no-audit --no-fund >/dev/null
  npx docusaurus build >/dev/null
)
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/build/." "$out/"
