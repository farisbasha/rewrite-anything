#!/usr/bin/env bash
# Plants the fourteen defects of the pre-registration (proof/PREREG.md, "Planted defects"), one at a time, into a copy of the Tailwind
# port, builds it with the proof's own build-port.sh, captures the states each one touches with the proof's flow steps, and judges it
# three ways against the original captured twice: structure, default pixel, strict pixel at the noise floor, plus the console check.
# A control row (the port unchanged, built and judged the same way, over every state) must pass; without it a "caught" may be a
# broken build.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir> [device]     Uses <workdir>/original-captures from gate.sh when there,
# else captures the original itself.
# Result: <workdir>/mutants/results.tsv
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
device="${2:-desktop-1280}"
root="$(cd "$here/../../../.." && pwd)"
orig="$work/original-captures/$device"
# On a fresh machine (the hosted web-mutants workflow) the reference is captured here, the way gate.sh captures it.
if [ ! -d "$orig/original-a" ] || [ ! -d "$orig/original-b" ]; then
  [ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
  "$root/scripts/web-proof/capture.sh" "$here" "$work/original-dist" original "$work/original-captures"
fi
mkdir -p "$work/mutants"
# the proof's mock API, on the port web-proof.json names, for every capture below (capture.sh starts it the same way for the proof)
node "$here/mock-api/server.mjs" "$(node -p 'require(process.argv[1]).mockApi.port' "$here/web-proof.json")" >/dev/null 2>&1 &
mock_pid=$!
trap 'kill "$mock_pid" 2>/dev/null || true' EXIT
sleep 1
subflow() { node -e 'const f=require(process.argv[1]);const want=process.argv.slice(3);f.states=f.states.filter(s=>want.includes(s.name));require("fs").writeFileSync(process.argv[2],JSON.stringify(f))' "$here/flow.json" "$@"; }

verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("error" if any(v.get("notCaptured") and v.get("notLoaded")!="port" for v in d.values()) else "blank" if any(v.get("notCaptured") for v in d.values()) else "fail" if any(v["verdict"]=="fail" for v in d.values()) else "pass")' || echo error
}

mutate() { # name, "state1 state2", then one or more edits: file under port/, text to find (must occur once), replacement
  local name="$1" states="$2" dir="$work/mutants/$1"
  shift 2
  rm -rf "$dir" && mkdir -p "$dir/src"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build .) | tar x -C "$dir/src"
  while [ "$#" -gt 0 ]; do
    python3 - "$dir/src/$1" "$2" "$3" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"pattern must occur once in {p}: {a!r} ({s.count(a)})"
open(p, "w").write(s.replace(a, b, 1))
PY
    shift 3
  done
  "$here/build-port.sh" "$dir/src" "$dir/dist" >"$dir/build.log" 2>&1 || { printf '%s\t%s\tbuild-failed\tbuild-failed\tbuild-failed\tbuild-failed\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"; rm -rf "$dir/src"; return; }
  rm -rf "$dir/src"
  # shellcheck disable=SC2086
  subflow "$dir/flow.json" $states
  node "$RWA" web capture "$dir/dist" --flow "$dir/flow.json" --device "$device" --console --out "$dir/out" >/dev/null 2>&1 || true
  local s p q c
  # each verdict is read from a file: a large report piped from stdout can arrive cut at 64 KiB
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --noise "$orig/original-a,$orig/original-b" --out "$dir/cmp-structural.json" >/dev/null 2>&1 || true
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --tolerant --out "$dir/cmp-pixel.json" >/dev/null 2>&1 || true
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --noise "$orig/original-a,$orig/original-b" --out "$dir/cmp-pixel-strict.json" >/dev/null 2>&1 || true
  s=$(verdict < "$dir/cmp-structural.json" 2>/dev/null || echo error)
  p=$(verdict < "$dir/cmp-pixel.json" 2>/dev/null || echo error)
  q=$(verdict < "$dir/cmp-pixel-strict.json" 2>/dev/null || echo error)
  node "$RWA" web console "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --out "$dir/cmp-console.json" >/dev/null 2>&1 || true
  c=$(verdict < "$dir/cmp-console.json" 2>/dev/null || echo error)
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$states" "$s" "$p" "$q" "$c" | tee -a "$work/mutants/results.tsv"
}

: > "$work/mutants/results.tsv"
T=src/app/pages/HomePage
ALL="home home-dark home-light home-de repos-not-found repos-empty repos-server-error repos-network-error repos-username-empty not-found not-found-link not-found-dark"
# control: the port unchanged, every state of the flow
mutate control-unchanged "$ALL" tailwind.config.js 'corePlugins: { preflight: false },' 'corePlugins: { preflight: false },'
# ---- the fourteen of the pre-registration, in its order
mutate preflight-on home tailwind.config.js 'corePlugins: { preflight: false },' 'corePlugins: { preflight: true },'
mutate title-text-3xl home $T/components/Title.tsx "'text-[32px] font-bold" "'text-3xl font-bold"
mutate as-prop-dropped home $T/Features/index.tsx '<h2 className={titleClass}>Features</h2>' '<h1 className={titleClass}>Features</h1>'
mutate nav-icon-margin home src/app/components/NavBar/Nav.tsx ' [&_.icon]:mr-[0.25rem]' ''
mutate label-margin-global home \
  $T/Features/ThemeSwitch/index.tsx '<FormLabel className="mt-0 mx-0 mb-[0.625rem]">' '<FormLabel>' \
  $T/Features/GithubRepoForm/index.tsx '<FormLabel className="mt-0 mr-0 mb-[0.25rem] ml-[0.125rem]">' '<FormLabel>' \
  src/app/components/FormLabel/index.tsx "className ?? 'm-0'" "className ?? 'mt-0 mx-0 mb-[0.625rem]'"
mutate odd-rows-even home $T/Features/GithubRepoForm/RepoItem.tsx 'odd:bg-background-variant' 'even:bg-background-variant'
mutate radio-padding-rounded home-light src/app/components/Radio/index.tsx 'pl-[1.375rem]' 'pl-5'
mutate radio-dot-no-content home-light src/app/components/Radio/index.tsx "\"after:content-[''] after:absolute" '"after:absolute'
mutate dark-class-missing home-dark src/styles/theme/ThemeProvider.tsx "document.documentElement.classList.toggle('dark', dark);" 'void dark;'
mutate dark-variant-row home-dark src/styles/index.css '    --background-variant: rgba(28, 26, 26, 1);' ''
mutate body-bg-fixed home-dark src/styles/index.css '    background-color: var(--background);' '    background-color: rgba(255, 255, 255, 1);'
mutate theme-not-restored not-found-dark src/styles/theme/utils.ts "(localStorage.getItem('selectedTheme') as ThemeKeyType) || null" 'null'
mutate error-text-secondary repos-not-found $T/Features/GithubRepoForm/index.tsx '<span className="text-text">{repoErrorText(error)}</span>' '<span className="text-text-secondary">{repoErrorText(error)}</span>'
mutate notfound-span-size not-found src/app/pages/NotFoundPage/index.tsx 'aria-label="Crying Face" className="text-[3.125rem]"' 'aria-label="Crying Face"'
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\tconsole\n'; cat "$work/mutants/results.tsv"
