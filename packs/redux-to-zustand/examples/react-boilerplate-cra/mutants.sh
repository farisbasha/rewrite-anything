#!/usr/bin/env bash
# Plants the eight defects of the pre-registration (proof/PREREG.md, "Planted defects"), one at a time, into a copy of the Zustand
# port, builds it with the proof's own build-port.sh, captures the whole flow on the desktop viewport (as pre-registered), and judges
# it three ways against the original captured twice: structure, default pixel, strict pixel at the noise floor, plus the console check.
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
S=src/app/pages/HomePage/Features/GithubRepoForm/slice/index.ts
F=src/app/pages/HomePage/Features/GithubRepoForm/index.tsx
ALL="$(node -p 'require(process.argv[1]).states.map(s=>s.name).join(" ")' "$here/flow.json")"
# control: the port unchanged, every state of the flow
mutate control-unchanged "$ALL" $S 'let latest = 0;' 'let latest = 0;'
# ---- the eight of the pre-registration, in its order; each over the whole flow
# async.01: no check that the call is still the newest before it sets the answer
mutate latest-wins-dropped "$ALL" $S '        const repos = (await request(requestURL)) as Repo[];
        if (id !== latest) return;' '        const repos = (await request(requestURL)) as Repo[];'
# store.02: the load sets loading but keeps the list and the error
mutate load-keeps-list "$ALL" $S '      set({ loading: true, error: null, repositories: [] });' '      set({ loading: true });'
# store.02: the 404 branch leaves loading true
mutate loading-not-reset "$ALL" $S '          set({ error: RepoErrorType.USER_NOT_FOUND, loading: false });' '          set({ error: RepoErrorType.USER_NOT_FOUND });'
# mw.02: the write to localStorage dropped
mutate theme-not-saved "$ALL" src/app/pages/HomePage/Features/ThemeSwitch/index.tsx '    saveTheme(value); // mw.02: the raw value under the original'"'"'s key
' '    void saveTheme;
'
# select.02: two fields in one selector that returns a new object, no useShallow
mutate selector-new-object "$ALL" $F '  const isLoading = useGithubRepoFormStore(selectLoading);
  const error = useGithubRepoFormStore(selectError);' '  const { isLoading, error } = useGithubRepoFormStore(s => ({
    isLoading: selectLoading(s),
    error: selectError(s),
  }));'
# async.05: the mount load not ported
mutate mount-load-dropped "$ALL" $F '      loadRepos(); // async.05: the load stays in the mount effect' '      void loadRepos; // async.05 dropped'
# async.03: the username the action was called with (read at call time) instead of the store's after the wait
mutate username-from-closure "$ALL" $S '      const id = ++latest;' '      const id = ++latest;
      const calledWith = get().username;' $S '      const username = get().username;' '      const username = calledWith;'
# async.02: the debounce dropped
mutate debounce-dropped "$ALL" $S '      await sleep(500);
      if (id !== latest) return;' '      void sleep;'
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\tconsole\n'; cat "$work/mutants/results.tsv"
