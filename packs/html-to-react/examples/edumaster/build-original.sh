#!/usr/bin/env bash
# Builds the plain HTML original at its pinned commit. Usage: build-original.sh <out-dir>   (leaves the site in <out-dir>)
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA. No build step and no API: the files of the
# checkout are served as they are (index.html, pages/*.html, assets/, Images/), without the README's screenshots folder. The pages
# load their fonts from Google Fonts, as upstream does; the port links the same stylesheet. Needs git.
set -euo pipefail
REPO=https://github.com/muhammad-usman-web-dev/edumaster-multi-page   # MIT, see ../LICENSE.md
PIN=7abac751ef8e1f95b845a60d8a53db7d021cc083
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"
[ -d "$src/.git" ] || git clone -q "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"
test -z "$(git -C "$src" status --porcelain)"
rm -rf "$out" && mkdir -p "$out"
cp -R "$src/index.html" "$src/pages" "$src/assets" "$src/Images" "$out/"
