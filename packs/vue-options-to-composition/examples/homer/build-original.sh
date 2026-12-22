#!/usr/bin/env bash
# Builds the Homer original at its pinned commit. Usage: build-original.sh <out-dir>   (leaves the built site in <out-dir>)
# Runs in the judge job (read-only token, no secrets). Third-party code, pinned by SHA, installed from its own lockfile with
# install scripts off. pnpm comes from the original's `packageManager` field through corepack (version and sha512 checked there).
# The data is the original's own offline demo (dummy-data/): what `pnpm demo` answers for assets/config.yml, assets/features.yml
# and assets/minimal.yml is copied to those names in the built folder, and dummy-data/ next to them. No file of the checkout changes.
# Needs git, node 22+ with corepack.
set -euo pipefail
REPO=https://github.com/bastienwirtz/homer   # Apache-2.0, see ../LICENSE.md
PIN=d63fb61a15cd9b779bb53023138147ee187fc59f   # tag v26.12.3
out="$(mkdir -p "${1:?out dir}" && cd "$1" && pwd)"
src="$out.src"
[ -d "$src/.git" ] || git clone -q "$REPO" "$src"
git -C "$src" checkout -q -f "$PIN"
test "$(git -C "$src" rev-parse HEAD)" = "$PIN"
test -z "$(git -C "$src" status --porcelain)"
(
  cd "$src"
  export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
  corepack pnpm install --frozen-lockfile --ignore-scripts
  corepack pnpm build
)
test -z "$(git -C "$src" status --porcelain --untracked-files=no)"
rm -rf "$out" && mkdir -p "$out" && cp -R "$src/dist/." "$out/"
cp -R "$src/dummy-data" "$out/dummy-data"
cp "$src/dummy-data/demo.yml" "$out/assets/config.yml"
cp "$src/dummy-data/demo-features.yml" "$out/assets/features.yml"
cp "$src/dummy-data/demo-minimal.yml" "$out/assets/minimal.yml"
