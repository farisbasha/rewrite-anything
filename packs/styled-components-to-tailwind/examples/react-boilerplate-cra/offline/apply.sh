#!/usr/bin/env bash
# Makes a built app load the Inter stylesheet from a local copy, so a capture never reads the network.
# Usage: offline/apply.sh <built-dir>. Both build scripts call it on their output, so both sides change the same way.
# The one Google Fonts <link> address of the original's public/index.html is replaced, nothing else; see offline/README.md.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir="${1:?built dir}"
index="$dir/index.html"
google='https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;700&display=swap'
grep -qF "$google" "$index"
mkdir -p "$dir/offline-fonts"
cp "$here/inter.css" "$here/inter-v21-latin.woff2" "$dir/offline-fonts/"
node -e '
const fs = require("fs"); const [f, from] = process.argv.slice(1);
fs.writeFileSync(f, fs.readFileSync(f, "utf8").split(from).join("/offline-fonts/inter.css"));' "$index" "$google"
! grep -q 'fonts.googleapis.com' "$index"
