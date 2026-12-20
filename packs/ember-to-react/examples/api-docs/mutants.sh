#!/usr/bin/env bash
# Plants the nineteen defects pre-registered in ../../proof/PREREG.md, one at a time, into a copy of the React port, builds it as the
# port's own `npm run build` does (fonts, type check, vite build) and adds the proof's data as build-port.sh does, captures the states
# each one touches with the proof's own flow steps (console recorded), and judges it four ways against the original captured twice:
# structure, default pixel (tolerant), strict pixel at the noise floor, and the console check. A control row (the port unchanged,
# built and judged the same way) must pass all four; without it a "caught" may be a broken build.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir> [device]     Reuses <workdir>/original-captures from gate.sh when present,
# builds and captures the original itself otherwise. Result: <workdir>/mutants/results.tsv
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
device="${2:-desktop-1280}"
orig="$work/original-captures/$device"
mkdir -p "$work/mutants"
subflow() { # <out> <state>...: the named states of flow.json, in flow order
  node -e '
const f = require(process.argv[1]); const want = new Set(process.argv.slice(3));
f.states = f.states.filter((s) => want.has(s.name));
require("fs").writeFileSync(process.argv[2], JSON.stringify(f));' "$here/flow.json" "$1" "${@:2}"
}

# The reference: the original, captured twice over the whole flow.
if [ ! -d "$orig/original-a" ] || [ ! -d "$orig/original-b" ]; then
  [ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
  for run in a b; do
    node "$RWA" web capture "$work/original-dist" --flow "$here/flow.json" --device "$device" --console --out "$orig/original-$run" >/dev/null
  done
fi

# one install of the port's dependencies, shared by every mutant (a symlink, never copied)
base="$work/mutants/base"
if [ ! -d "$base/node_modules" ]; then
  rm -rf "$base" && mkdir -p "$base"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=dist .) | tar x -C "$base"
  (cd "$base" && npm ci --silent)
fi

verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("error" if any(v.get("notCaptured") for v in d.values()) else "fail" if any(v["verdict"]=="fail" for v in d.values()) else "pass")' || echo error
}
console_verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin); s=d.get("states",d); vals=s.values() if isinstance(s,dict) else s; print("fail" if any((v.get("verdict") if isinstance(v,dict) else None)=="fail" for v in vals) else "pass")' || echo error
}
. "$here/../../../../scripts/web-proof/mutants-lib.sh"

# mutate <name> "<states>" then triples of: <file> <text to find> <replacement> (each text must occur once in its file)
mutate() {
  local name="$1" states="$2" dir="$work/mutants/$1"
  shift 2
  if [ -n "${ONLY:-}" ] && [[ " $ONLY " != *" $name "* ]]; then return 0; fi
  rm -rf "$dir" && mkdir -p "$dir/src"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=dist .) | tar x -C "$dir/src"
  while [ $# -gt 0 ]; do
    python3 - "$dir/src/$1" "$2" "$3" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"pattern must occur once in {p}: {a!r} ({s.count(a)})"
open(p, "w").write(s.replace(a, b, 1))
PY
    shift 3
  done
  ln -s "$base/node_modules" "$dir/src/node_modules"
  # the same steps as the port's `npm run build` (copy-fonts, fetch-assets, type check, vite build), then the data as build-port.sh adds it
  if ! (cd "$dir/src" && node scripts/copy-fonts.mjs && node scripts/fetch-assets.mjs && npx tsc --noEmit && npx vite build) >"$dir/build.log" 2>&1; then
    printf '%s\t%s\terror\terror\terror\terror\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"
    defect_logs "$dir"
    return 0
  fi
  cp -R "$here/data/json-docs" "$here/data/rev-index" "$dir/src/dist/"
  # shellcheck disable=SC2086
  subflow "$dir/flow.json" $states
  node "$RWA" web capture "$dir/src/dist" --flow "$dir/flow.json" --device "$device" --console --out "$dir/out" >"$dir/capture.log" 2>&1 || true
  local s p q c
  s=$(verdict_of s "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --noise "$orig/original-a,$orig/original-b")
  p=$(verdict_of p "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --tolerant)
  q=$(verdict_of q "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --noise "$orig/original-a,$orig/original-b")
  node "$RWA" web console "$orig/original-a" "$dir/out" "$dir/out" --flow "$dir/flow.json" --out "$dir/console.json" >/dev/null 2>&1 || true
  c=$(console_verdict <"$dir/console.json" || true)
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$states" "$s" "$p" "$q" "$c" | tee -a "$work/mutants/results.tsv"
}

V=src/lib/versions.ts
S=src/components/Sidebar.tsx
C=src/components/ClassPage.tsx
P=src/components/Pages.tsx
R=src/router.tsx
M=src/components/Markdown.tsx
[ -n "${ONLY:-}" ] || : > "$work/mutants/results.tsv"
# control: the port unchanged, over every state a defect below touches
mutate control-unchanged "home class class-show-all class-templates-helpers class-private-empty module module-functions version-switch version-switch-missing ember-data legacy-class not-found" \
  $R "export const router = createBrowserRouter([" "export const router = createBrowserRouter(["
mutate release-oldest home \
  $V "  return sorted[sorted.length - 1];" "  return sorted[0];"
mutate computed-in-toc home \
  $S "moduleID !== '@ember/object/computed' ? (" "true ? ("
mutate private-classes-shown home \
  $S "getRelationshipIDs(model, showPrivateClasses ? 'classes' : 'public-classes')" "getRelationshipIDs(model, 'classes')" \
  $S "getModuleRelationships(model, showPrivateClasses ? 'modules' : 'public-modules')" "getModuleRelationships(model, 'modules')"
mutate members-unsorted class \
  $C ".sort((a, b) => (a.item.name < b.item.name ? -1 : a.item.name > b.item.name ? 1 : a.index - b.index))" ".sort((a, b) => a.index - b.index)"
mutate inherited-not-default class \
  $R "applyVisibilityFilter(new URL(request.url).searchParams.get('show') ?? 'inherited');" "applyVisibilityFilter(new URL(request.url).searchParams.get('show') ?? '');"
mutate show-param-ignored class-show-all \
  $R "applyVisibilityFilter(new URL(request.url).searchParams.get('show') ?? 'inherited');" "applyVisibilityFilter('inherited');"
mutate since-dropped class \
  $C "{r.since && (" "{false && ("
mutate markdown-as-text class \
  $M "return <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html ?? '') }} />;" "return <div>{markdown}</div>;"
mutate code-not-highlighted class-templates-helpers \
  src/lib/markdown.ts "subParser('githubCodeBlocks', (" "subParser('githubCodeBlocksUnused', ("
mutate import-example-missing class \
  src/services/services.ts "return mappings.filter((e) => e.localName === name).length > 0;" "return false;"
mutate access-label-dropped class-private-empty \
  $C "{r.access && (" "{false && ("
mutate submodules-dropped module \
  $P "{submodules.length > 0 && (" "{false && ("
mutate all-functions-always module-functions \
  $P "if (r.allstaticfunctions && showPrivateClasses)" "if (r.allstaticfunctions)" \
  $P "const functions = showPrivateClasses && r.allstaticfunctions ?" "const functions = r.allstaticfunctions ?"
mutate version-switch-index version-switch \
  $S "if (crossing) return" "if (true) return"
mutate missing-version-generic version-switch-missing \
  $R "if (committedRoute === routeName) {" "if (false) {"
mutate overview-redirect-dropped ember-data \
  $R "if (pv.projectId === 'ember-data' && modules.indexOf('ember-data-overview') !== -1)" "if (false)"
mutate legacy-mapping-ignored legacy-class \
  $R "if (className !== mapped.newName) {" "if (false) {"
mutate catch-all-home not-found \
  $R "{ id: 'not-found', path: '*', element: <NotFound /> }" "{ id: 'not-found', path: '*', loader: () => redirect('/ember/release') }"
mutate github-tag-suffix class \
  src/lib/github.ts "isEmberProject && majorVersion >= 6 ?" "false ?"
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\tconsole\n'; cat "$work/mutants/results.tsv"
