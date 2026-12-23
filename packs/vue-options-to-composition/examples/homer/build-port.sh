#!/usr/bin/env bash
# Builds the Composition API port of Homer. Usage: build-port.sh <port-source-dir> <out-dir>   (leaves the built site in <out-dir>)
# Runs in an unprivileged job (no token, no secrets): the only step that executes the port's own build. The script comes from the
# judge checkout, never from the port.
#
# The port changes only script blocks (PREREG: same templates, styles, packages and build), so <port-source-dir> holds only what
# the port wrote: src/App.vue, every src/components/**/*.vue and src/composables/. Everything else (package.json, the lockfile,
# vite.config.js, src/main.js, src/utils/, src/assets/, public/, dummy-data/) comes from the original at the same pinned commit as
# build-original.sh, checked out here. Before the port's files go in, the original's src/mixins/ and every .vue file are removed,
# so the build fails if the port leans on a file it did not port. The built folder gets the same demo data as the original's.
# Needs git, node 22+ with corepack.
set -euo pipefail
REPO=https://github.com/bastienwirtz/homer   # Apache-2.0, see ../LICENSE.md
PIN=d63fb61a15cd9b779bb53023138147ee187fc59f   # tag v26.12.3, the same pin as build-original.sh
src="$(cd "${1:?port source dir}" && pwd)"
out="$(mkdir -p "${2:?out dir}" && cd "$2" && pwd)"
base="$out.base"
[ -d "$base/.git" ] || git clone -q "$REPO" "$base"
git -C "$base" checkout -q -f "$PIN"
git -C "$base" clean -qfdx -e node_modules
test "$(git -C "$base" rev-parse HEAD)" = "$PIN"
# the port replaces every component and both mixins
rm -rf "$base/src/mixins"
find "$base/src" -name '*.vue' -delete
cp -R "$src/src/." "$base/src/"
# every component of the port is <script setup> (a plain <script> beside it is allowed for module scope), and nothing imports a mixin
bad=""
while IFS= read -r f; do
  if grep -q '<script' "$f" && ! grep -q '<script setup' "$f"; then bad="$bad ${f#"$base/"}"; fi
  if grep -Eq 'export default \{|mixins:|@/mixins/' "$f"; then bad="$bad ${f#"$base/"}"; fi
done < <(find "$base/src" -name '*.vue')
[ -z "$bad" ] || { echo "not ported to <script setup>:$bad" >&2; exit 1; }
(
  cd "$base"
  export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
  if [ "${RWA_FRESH:-0}" = 1 ]; then
    # monthly fresh re-proof: the newest versions the ranges in package.json allow, lockfile ignored
    rm -f pnpm-lock.yaml && corepack pnpm install --ignore-scripts
  else
    corepack pnpm install --frozen-lockfile --ignore-scripts
  fi
  corepack pnpm build
)
rm -rf "$out" && mkdir -p "$out" && cp -R "$base/dist/." "$out/"
cp -R "$base/dummy-data" "$out/dummy-data"
cp "$base/dummy-data/demo.yml" "$out/assets/config.yml"
cp "$base/dummy-data/demo-features.yml" "$out/assets/features.yml"
cp "$base/dummy-data/demo-minimal.yml" "$out/assets/minimal.yml"
# the hosted run records the installed versions of web-proof.json's `stack` from <port-source-dir>/node_modules
ln -sfn "$base/node_modules" "$src/node_modules"
