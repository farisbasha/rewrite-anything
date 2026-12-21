#!/usr/bin/env bash
# Plants the twenty defects pre-registered in ../../proof/PREREG.md, one at a time, into a copy of the React port, builds it as the
# port's own `npm run build` does (the photographs copied from the original at its pin, as build-port.sh does), captures the states
# each one touches with the proof's own flow steps at both viewports (console recorded), and judges it four ways against the
# original captured twice: structure, default pixel (tolerant), strict pixel at the noise floor, and the console check. The verdict
# of a check is the worse of the two viewports. A control row (the port unchanged, built and judged the same way) must pass all four;
# without it a "caught" may be a broken build. The site keeps no data, so every state is independent.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>     Result: <workdir>/mutants/results.tsv
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
DEVICES="galaxy-a22-5g desktop-1280"
mkdir -p "$work/mutants"
subflow() { node -e 'const f=require(process.argv[1]);const w=new Set(process.argv.slice(3));f.states=f.states.filter(s=>w.has(s.name));require("fs").writeFileSync(process.argv[2],JSON.stringify(f))' "$here/flow.json" "$@"; }

# The reference: the original, captured twice per viewport over the whole flow.
[ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
for device in $DEVICES; do
  for run in a b; do
    o="$work/original-captures/$device/original-$run"
    [ -d "$o" ] || node "$RWA" web capture "$work/original-dist" --flow "$here/flow.json" --device "$device" --console --out "$o" >/dev/null
  done
done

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

# mutate <name> "<states>" then pairs of: <file> <text to find> <replacement> (each text must occur once in its file)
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
  # the same steps as the port's `npm run build` (type check, vite build), then the photographs as build-port.sh adds them
  if ! (cd "$dir/src" && npx tsc --noEmit && npx vite build) >"$dir/build.log" 2>&1; then
    printf '%s\t%s\terror\terror\terror\terror\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"
    defect_logs "$dir"
    return 0
  fi
  mkdir -p "$dir/src/dist/pages" && cp -R "$work/original-dist/Images" "$dir/src/dist/Images" && cp "$work/original-dist/pages/library.png" "$dir/src/dist/pages/"
  # shellcheck disable=SC2086
  subflow "$dir/flow.json" $states
  local S=() P=() Q=() C=() device o
  for device in $DEVICES; do
    o="$work/original-captures/$device"
    node "$RWA" web capture "$dir/src/dist" --flow "$dir/flow.json" --device "$device" --console --out "$dir/out-$device" >>"$dir/capture.log" 2>&1 || true
    S+=("$(verdict_of "s-$device" "$o/original-a" "$dir/out-$device" --flow "$dir/flow.json" --noise "$o/original-a,$o/original-b")")
    P+=("$(verdict_of "p-$device" "$o/original-a" "$dir/out-$device" --flow "$dir/flow.json" --pixel --device "$device" --tolerant)")
    Q+=("$(verdict_of "q-$device" "$o/original-a" "$dir/out-$device" --flow "$dir/flow.json" --pixel --device "$device" --noise "$o/original-a,$o/original-b")")
    node "$RWA" web console "$o/original-a" "$dir/out-$device" "$dir/out-$device" --flow "$dir/flow.json" --out "$dir/console-$device.json" >/dev/null 2>&1 || true
    C+=("$(console_verdict <"$dir/console-$device.json" || echo error)")
  done
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$states" "$(worst "${S[@]}")" "$(worst "${P[@]}")" "$(worst "${Q[@]}")" "$(worst "${C[@]}")" | tee -a "$work/mutants/results.tsv"
}

L=src/site/Layout.tsx
F=src/site/forms.tsx
I=src/site/Filter.tsx
[ -n "${ONLY:-}" ] || : > "$work/mutants/results.tsv"
# control: the port unchanged, over every state a defect below touches
mutate control-unchanged "home home-scrolled home-search menu-escape theme-dark theme-persists courses-filter courses-search courses-search-url courses-card blog-newsletter faq-open contact-empty contact-short contact-native-email contact-sent contact-newsletter" \
  $L "<ScrollToTop />" "<ScrollToTop />"
mutate detail-nav-unmapped courses-card \
  $L "(pageName.startsWith('course-details') && linkPage === 'courses') ||" "false ||"
mutate scroll-top-missing home-scrolled \
  $L "<ScrollToTop />" ""
mutate counter-no-suffix home-scrolled \
  src/site/Counter.tsx "setText(Math.floor(eased * count).toLocaleString() + suffix);" "setText(Math.floor(eased * count).toLocaleString());"
mutate year-hard-coded contact-newsletter \
  $L "const year = new Date().getFullYear().toString();" "const year = '2025';"
mutate search-param-renamed home-search \
  src/pages/Home.tsx 'name="search" placeholder="Search courses..."' 'name="q" placeholder="Search courses..."'
mutate search-url-ignored courses-search-url \
  $I "const initial = params.get('search') ?? '';" "const initial = params.get('search-ignored') ?? '';"
mutate search-case-sensitive courses-search \
  $I "const phrase = queryRef.current.toLowerCase().trim();" "const phrase = queryRef.current.trim();"
mutate filter-shows-all courses-filter \
  $I "if (category === 'all' || category === it.category) {" "if (category === 'all' || category !== '') {"
mutate card-click-dead courses-card \
  src/site/cards.ts "    if (kind === 'course-card') navigate('/pages/course-details.html');" "    if (kind === 'course-card') return;"
mutate drawer-ignores-escape menu-escape \
  $L "if (e.key === 'Escape')" "if (e.key === 'Esc')"
mutate theme-not-stored theme-persists \
  $L "localStorage.setItem('theme', next);" ""
mutate theme-icon-stale theme-dark \
  $L "{theme === 'dark' ? sun : moon}" "{theme === 'dark' ? moon : moon}"
mutate faq-no-toggle faq-open \
  src/site/Faq.tsx "toggle: () => setOpen((o) => !o)" "toggle: () => setOpen((o) => o)"
mutate required-message-changed contact-empty \
  $F "required: 'This field is required.'," "required: 'This field is required',"
mutate min-length-off contact-short \
  $F "minLength: (v, min) => v.trim().length >= Number(min)," "minLength: (v, min) => v.trim().length >= Number(min) / 2,"
mutate form-not-reset contact-sent \
  $F "for (const f of fields.current.values()) f.reset();" ""
mutate novalidate-added contact-native-email \
  $F "const props = { className, onSubmit, 'data-validate': '', ...rest };" "const props = { className, onSubmit, 'data-validate': '', noValidate: true, ...rest };"
mutate validation-everywhere blog-newsletter \
  $L "{validate ? (" "{validate || true ? ("
mutate optional-phone-checked contact-empty \
  $F "if (value.trim() === '' && !rules.includes('required')) return null;" "if (value.trim() === '' && !rules.includes('required') && !rules.includes('phone')) return null;"
mutate success-message-missing contact-sent \
  $F "setSuccess(true);" ""
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\tconsole\n'; cat "$work/mutants/results.tsv"
