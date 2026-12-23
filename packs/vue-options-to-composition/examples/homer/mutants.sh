#!/usr/bin/env bash
# Plants defects, one at a time, into a copy of the Composition API port, builds it with the proof's own build-port.sh, captures
# the states each one touches with the proof's flow steps, and judges it three ways against the original captured twice: structure,
# default pixel, strict pixel at the noise floor, plus the console check. A control row (the port unchanged, built and judged the
# same way) must pass; without it a "caught" may be a broken build.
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
subflow() { node -e 'const f=require(process.argv[1]);const want=process.argv.slice(3);f.states=f.states.filter(s=>want.includes(s.name));require("fs").writeFileSync(process.argv[2],JSON.stringify(f))' "$here/flow.json" "$@"; }

verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("error" if any(v.get("notCaptured") and v.get("notLoaded")!="port" for v in d.values()) else "blank" if any(v.get("notCaptured") for v in d.values()) else "fail" if any(v["verdict"]=="fail" for v in d.values()) else "pass")' || echo error
}

mutate() { # name, "state1 state2", file under port/, text to find (must occur once), replacement
  local name="$1" states="$2" file="$3" from="$4" to="$5" dir="$work/mutants/$1"
  rm -rf "$dir" && mkdir -p "$dir/src"
  (cd "$here/port" && tar c --exclude=node_modules .) | tar x -C "$dir/src"
  python3 - "$dir/src/$file" "$from" "$to" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"pattern must occur once in {p}: {a!r} ({s.count(a)})"
open(p, "w").write(s.replace(a, b, 1))
PY
  # one build folder for every mutant, so the original's checkout and its node_modules are installed once
  "$here/build-port.sh" "$dir/src" "$work/mutants/build" >"$dir/build.log" 2>&1 || { printf '%s\t%s\tbuild-failed\tbuild-failed\tbuild-failed\tbuild-failed\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"; return; }
  rm -rf "$dir/dist" && cp -R "$work/mutants/build" "$dir/dist"
  # shellcheck disable=SC2086
  subflow "$dir/flow.json" $states
  node "$RWA" web capture "$dir/dist" --flow "$dir/flow.json" --device "$device" --console --out "$dir/out" >/dev/null 2>&1 || true
  local s p q c
  # each verdict is read from a file: a large report piped from stdout can arrive cut at 64 KiB
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --noise "$orig/original-a,$orig/original-b" --out "$dir/structural.json" >/dev/null 2>&1 || true
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --tolerant --out "$dir/pixel.json" >/dev/null 2>&1 || true
  node "$RWA" web compare "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --noise "$orig/original-a,$orig/original-b" --out "$dir/pixel-strict.json" >/dev/null 2>&1 || true
  s=$(verdict < "$dir/structural.json" 2>/dev/null || echo error)
  p=$(verdict < "$dir/pixel.json" 2>/dev/null || echo error)
  q=$(verdict < "$dir/pixel-strict.json" 2>/dev/null || echo error)
  node "$RWA" web console "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --out "$dir/console.json" >/dev/null 2>&1 || true
  c=$(verdict < "$dir/console.json" 2>/dev/null || echo error)
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$states" "$s" "$p" "$q" "$c" | tee -a "$work/mutants/results.tsv"
}

: > "$work/mutants/results.tsv"
# control: the port unchanged, over every state the defects below touch
mutate control-unchanged "home home-scroll-1 home-scroll-2 home-scroll-3 home-dark search-param search-escape features hash-switch unknown-page" src/App.vue "loaded.value = true;" "loaded.value = true;"
# ---- the eight of the pre-registration (the deep watcher replaced: see PREREG amendment 1)
mutate props-destructured hash-switch src/components/Message.vue "watch(
  () => props.item," "const { item: firstItem } = props;
watch(
  () => firstItem,"
mutate missing-value "home home-scroll-1 home-scroll-2 home-scroll-3" src/components/services/Ping.vue "serverError.value === false" "serverError === false"
mutate watch-not-immediate home src/components/Message.vue "  { immediate: true }," "  {},"
mutate provide-copied-value features src/App.vue "provide(\"isDark\", () => isDark.value);" "const darkAtSetup = isDark.value;
provide(\"isDark\", () => darkAtSetup);"
mutate mixin-order-swapped "home home-scroll-1 home-scroll-2 home-scroll-3" src/components/services/PiHole.vue "start({ autoUpdateMethod: () => autoUpdateMethod });

if" "if" 
mutate expose-missing unknown-page src/components/ConnectivityChecker.vue "defineExpose({ checkOffline });" ""
mutate inject-no-default "home home-scroll-1 home-scroll-2 home-scroll-3" src/composables/useTheme.js "inject(\"isDark\", () => () => false, true)" "inject(\"isDark\")"
mutate emit-renamed home-dark src/components/DarkMode.vue "  emit(\"updated\", isDark.value);
  document.activeElement?.blur();" "  emit(\"update\", isDark.value);
  document.activeElement?.blur();"
# ---- more Composition API slips
mutate scheduler-new-key hash-switch src/composables/useService.js "    updateScheduler.unregister(key);
  });" "    updateScheduler.unregister(schedulerKey(name, () => props.item));
  });"
mutate template-ref-renamed "search-param search-escape" src/components/SearchInput.vue "useTemplateRef(\"search\")" "useTemplateRef(\"searchInput\")"
mutate onhashchange-missing hash-switch src/App.vue "window.onhashchange = buildDashboard; // life.05" ""
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\tconsole\n'; cat "$work/mutants/results.tsv"
