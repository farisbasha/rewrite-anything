#!/usr/bin/env bash
# Plant the defects of proof/DEFECTS.md, one at a time, in a copy of the hooks port, and check that the structural check, the
# pixel check with the default thresholds and the strict pixel check (budget = the noise floor of the original) each report them.
# Each defect is a mistake the class-to-hooks rewrite invites (a replaced instead of merged state, a wrong dependency list, a
# dropped cleanup). The flow is the whole flow of the proof, on the desktop viewport. The reference is the original captured
# twice: reuses <workdir>/original-captures when gate.sh made them, builds and captures the original itself if not.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>     Result: <workdir>/mutants/results.tsv
# Needs node 22, git, npm, Chrome and `rwa` built, like gate.sh. The mock API is stateless: no reset between captures.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
PORT=${PORT:-18095}
export WEB_PROOF_API="http://127.0.0.1:$PORT"
export REACT_APP_API_ROOT="$WEB_PROOF_API/api"
device=desktop-1280
flow="$here/flow.json"
orig="$work/original-captures/$device"
ref="$orig/original-a"
mkdir -p "$work/mutants"

node "$here/mock-api/server.mjs" "$PORT" >/dev/null & mock=$!
trap 'kill $mock' EXIT
sleep 1

capture() { # built dir, out dir: the whole flow, up to three tries
  for attempt in 1 2 3; do
    rm -rf "$2"
    node "$RWA" web capture "$1" --flow "$flow" --device $device --out "$2" --console >/dev/null && return 0
  done
  return 1
}
# A mutant whose flow stops part-way still has the states before it: those are judged, and the judge fails the missing ones.
capture_mutant() {
  capture "$@" && return 0
  ls "$2"/*.png >/dev/null 2>&1
}

if [ ! -d "$orig/original-a" ] || [ ! -d "$orig/original-b" ]; then
  [ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
  capture "$work/original-dist" "$orig/original-a"
  capture "$work/original-dist" "$orig/original-b"
fi

# one install of the port's dependencies, linked into every mutant
base="$work/mutants/base"
if [ ! -d "$base/node_modules" ]; then
  rm -rf "$base" && mkdir -p "$base"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build .) | tar x -C "$base"
  cp "$here/package-lock.original.json" "$base/package-lock.json"   # the port's lockfile is the original's (build-port.sh)
  (cd "$base" && npm ci --silent --ignore-scripts --no-audit --no-fund)
fi

verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("fail" if any(v["verdict"]=="fail" for v in d.values()) else "blank" if any(v.get("notCaptured") for v in d.values()) else "pass")' || echo error
}

. "$here/../../../../scripts/web-proof/mutants-lib.sh"

mutate() { # name, file, then pairs of: text to find, text to put in its place   (ONLY="a b" runs just those, keeps other rows)
  local name="$1" file="$2"; shift 2
  [ -z "${ONLY:-}" ] || [[ " $ONLY " == *" $name "* ]] || return 0
  [ -z "${ONLY:-}" ] || sed -i "/^$name\t/d" "$work/mutants/results.tsv"
  local dir="$work/mutants/$name"
  rm -rf "$dir" && mkdir -p "$dir/src-copy"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build .) | tar x -C "$dir/src-copy"
  python3 - "$dir/src-copy/$file" "$@" <<'PY'
import sys
p, pairs = sys.argv[1], sys.argv[2:]
s = open(p).read()
for a, b in zip(pairs[0::2], pairs[1::2]):
    assert s.count(a) == 1, f"pattern not found once in {p}: {a}"
    s = s.replace(a, b, 1)
open(p, "w").write(s)
PY
  if ! (cd "$dir/src-copy" && ln -s "$base/node_modules" node_modules && npm run build --silent && cp "$here/assets/main.css" build/main.css) >"$dir/build.log" 2>&1 \
    || ! capture_mutant "$dir/src-copy/build" "$dir/out" >"$dir/capture.log" 2>&1; then
    printf '%s\terror\terror\terror\n' "$name" | tee -a "$work/mutants/results.tsv"
    defect_logs "$dir"
    return 0
  fi
  local s p q
  s=$(verdict_of s "$ref" "$dir/out" --flow "$flow")
  p=$(verdict_of p "$ref" "$dir/out" --flow "$flow" --pixel --device $device --tolerant)
  q=$(verdict_of q "$ref" "$dir/out" --flow "$flow" --pixel --device $device --noise "$orig/original-a,$orig/original-b")
  printf '%s\t%s\t%s\t%s\n' "$name" "$s" "$p" "$q" | tee -a "$work/mutants/results.tsv"
}
[ -n "${ONLY:-}" ] || : > "$work/mutants/results.tsv"
C=src/components
# control: the port unchanged; it must pass all three checks
mutate control-unmodified $C/Header.js 'const Header = props => {' 'const Header = props => {'
# state.01: the setter replaces the form state instead of merging one field into it
mutate setstate-replaced $C/Settings.js \
  'setState(prev => Object.assign({}, prev, { [field]: value }));' 'setState({ [field]: value });'
# lifecycle.05: the reset that componentWillReceiveProps ran on every parent render, narrowed to currentUser changes
mutate reset-deps-narrowed $C/Settings.js '  }, [props]);' '  }, [props.currentUser]);'
# state.02: the form seeded from props in an effect after the first render instead of a lazy initial state
mutate seeded-in-effect $C/Settings.js \
  '    return props.currentUser ? Object.assign(initial, fromUser(props.currentUser)) : initial;' '    return initial;' \
  '    if (!mounted.current) {
      mounted.current = true;
      return;
    }
' '    mounted.current = true;
'
# state.04: the comment field is not emptied after the post
mutate comment-not-emptied $C/Article/CommentInput.js "    setBodyState('');
" ''
# lifecycle.04: the redirect effect with an empty dependency list (runs once, at mount)
mutate redirect-runs-once $C/App.js '  }, [redirectTo]);' '  }, []);'
# lifecycle.03: Login's componentWillUnmount dropped (the cleanup no longer calls it; the name stays used, CRA lints
# unused names as errors under CI=true)
mutate login-unload-dropped $C/Login.js '  useEffect(() => () => onUnload(), []);' '  useEffect(() => () => [onUnload], []);'
# structure.02: the subclass's override not passed (a prop name Profile does not read: ProfileFavorites renders Profile's tabs)
mutate override-not-passed $C/ProfileFavorites.js ' Tabs={FavoritesTabs}' ' FavoriteTabs={FavoritesTabs}'
# lifecycle.07: Profile reloads when the username changes (a "correct" dependency list the class did not have)
mutate profile-deps-added $C/Profile.js '    return () => onUnload();
  }, []);' '    return () => onUnload();
  }, [props.match.params.username]);'
[ -z "${EXTRA:-}" ] || . "$EXTRA" # more defects (scripts/web-proof/extra-mutants/)
echo "mutant	structural	pixel	pixel-strict"; cat "$work/mutants/results.tsv"
