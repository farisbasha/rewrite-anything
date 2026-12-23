#!/usr/bin/env bash
# Plants the page defects W1 to W9 of mutants.json (pre-registered in docs/nextjs-to-laravel.md), one at a time, in a copy of the
# Laravel port and judges each the way the web proof does: the copy is built by build-port.sh, started by start-port.sh, captured
# twice per viewport by capture.sh (the states the defect shows in) and compared by compare.sh with the captures of the original.
# The original is built and captured once, first, in the same states. A control row (the port unchanged) comes first: it must pass.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>     (the hosted workflow web-mutants.yml runs exactly this; Docker needed)
# Writes <workdir>/mutants/results.tsv: defect, states, structural, pixel (default thresholds), pixel-strict (budget = noise floor of
# the original), then the failing results as `state@viewport (check)`. The judge's own files are kept as <defect>/cmp-<viewport>-<check>.json.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
export RWA="${RWA:?set RWA to dist/src/cli.js}"
m="$work/mutants"
mkdir -p "$m"
port_src="$(cd "$here/$(node -e 'console.log(require(process.argv[1]).portDir)' "$here/web-proof.json")" && pwd)"
# one pair folder per run, inside this folder so the proof's scripts (../start-port.sh ...) resolve as they do for gate.sh
pair="$here/.mutants-pair"
trap 'rm -rf "$pair"' EXIT
rm -rf "$pair" && mkdir -p "$pair"
states_all="$(node -e 'console.log([...new Set(require(process.argv[1]).defects.flatMap((d) => d.states))].join(" "))' "$here/mutants.json")"
pairfor() { # a pair folder whose flow keeps only the given states
  node -e '
const fs = require("fs");
const [src, dst, ...want] = process.argv.slice(1);
const p = JSON.parse(fs.readFileSync(src + "/web-proof.json"));
const f = JSON.parse(fs.readFileSync(src + "/flow.json"));
f.states = f.states.filter((s) => want.includes(s.name));
p.originalServer.script = "../" + p.originalServer.script;
p.portServer.script = "../" + p.portServer.script;
p.reset = "../" + p.reset;
p.pageChecks = {};
fs.writeFileSync(dst + "/flow.json", JSON.stringify(f));
fs.writeFileSync(dst + "/web-proof.json", JSON.stringify(p));' "$here" "$pair" "$@"
}
# the original, in every state any defect shows in
pairfor $states_all
[ -d "$work/original-dist/rig" ] || "$here/build-original.sh" "$work/original-dist" > "$m/build-original.log" 2>&1
[ -d "$work/original-captures" ] || "$root/scripts/web-proof/capture.sh" "$pair" "$work/original-dist" original "$work/original-captures" > "$m/capture-original.log" 2>&1

: > "$m/results.tsv"
mutate() { # name, "state1 state2", file (under the port), text to find (must occur once), replacement
  local name="$1" states="$2" file="$3" from="$4" to="$5" d="$m/$1"
  rm -rf "$d" && mkdir -p "$d/src"
  (cd "$port_src" && tar c --exclude=node_modules --exclude=vendor --exclude=.git .) | tar x -C "$d/src"
  python3 - "$d/src/$file" "$from" "$to" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"expected one {a!r} in {p}, found {s.count(a)}"
open(p, "w").write(s.replace(a, b, 1))
PY
  # shellcheck disable=SC2086
  pairfor $states
  bash "$here/build-port.sh" "$d/src" "$d/dist" > "$d/build.log" 2>&1 || { printf '%s\t%s\tbuild-failed\tbuild-failed\tbuild-failed\t\n' "$name" "$states" | tee -a "$m/results.tsv"; rm -rf "$d/src" "$d/dist"; return 0; }
  bash "$root/scripts/web-proof/capture.sh" "$pair" "$d/dist" port "$d/captures" > "$d/capture.log" 2>&1 || true
  bash "$root/scripts/web-proof/compare.sh" "$pair" "$work/original-captures" "$d/captures" "$d/judge" > "$d/judge.log" 2>&1 || true
  python3 - "$name" "$states" "$d" <<'PY' | tee -a "$m/results.tsv"
import json, os, shutil, sys
name, states, d = sys.argv[1:4]
judge = os.path.join(d, "judge")
checks = (("structural", "structural"), ("pixel-tolerant", "pixel"), ("pixel", "pixel-strict"))
row, failed = [name, states], set()
verdicts = {c: "pass" for _, c in checks}
for device in sorted(x for x in os.listdir(judge) if os.path.isdir(os.path.join(judge, x))) if os.path.isdir(judge) else []:
    for fname, label in checks:
        f = os.path.join(judge, device, fname + ".json")
        if not os.path.isfile(f):
            verdicts[label] = "error"
            continue
        shutil.copy(f, os.path.join(d, f"cmp-{device}-{fname}.json"))
        bad = [s for s, v in json.load(open(f))["states"].items() if v["verdict"] == "fail"]
        if bad and verdicts[label] == "pass":
            verdicts[label] = "fail"
        failed |= {f"{s}@{device} ({label})" for s in bad}
if not os.path.isdir(judge):
    verdicts = {c: "error" for c in verdicts}
print("\t".join(row + [verdicts[l] for _, l in checks] + [", ".join(sorted(failed))]))
PY
  rm -rf "$d/src" "$d/dist" "$d/captures" "$d/judge"
  docker image rm -f rwa-nlw-new >/dev/null 2>&1 || true
}

# the control: the port unchanged (it must pass)
mutate control-unmodified "$(node -e 'console.log(require(process.argv[1]).defects[0].states.join(" "))' "$here/mutants.json")" "composer.json" '"name": "laravel/laravel"' '"name": "laravel/laravel"'
node -e '
const m = require(process.argv[1]);
for (const d of m.defects) console.log([d.id, d.states.join(" "), d.file, d.old, d.new].map((x) => Buffer.from(x).toString("base64")).join(" "));' "$here/mutants.json" |
  while read -r id st fl ol nw; do
    dec() { printf '%s' "$1" | base64 -d; }
    mutate "$(dec "$id")" "$(dec "$st")" "$(dec "$fl")" "$(dec "$ol")" "$(dec "$nw")" < /dev/null
  done
printf 'defect\tstates\tstructural\tpixel\tpixel-strict\tfailing\n'
cat "$m/results.tsv"
