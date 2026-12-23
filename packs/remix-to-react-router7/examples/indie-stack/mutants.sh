#!/usr/bin/env bash
# Plants the defects pre-registered in ../../proof/PREREG.md one at a time into a copy of the React Router 7 port, builds each copy
# with build-port.sh, captures the states the defect touches with the proof's own capture.sh (both viewports, twice each, console
# and no-JavaScript checks as in web-proof.json) and judges them with the proof's own compare.sh against the original captured once
# by this script with the whole flow. A control row (the port unchanged, every state) must pass; without it a "caught" may be a
# broken build. Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>     Needs node 22, git, npm, Chrome.
# Result: <workdir>/mutants/results.tsv (defect, states, verdict, the failing results). Run by "Web seeded defects (hosted)".
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
export RWA="${RWA:?set RWA to dist/src/cli.js}"
export RWA_R2RR7_DB_DIR="$work/db"
mkdir -p "$work/mutants"
# A pair folder per mutant, next to this one, whose flow keeps only the states the defect touches.
sub="$here/../indie-stack-mutant"
trap 'rm -rf "$sub"' EXIT
subpair() { # <states...>
  rm -rf "$sub" && mkdir -p "$sub"
  cp "$here"/*.sh "$here/web-proof.json" "$sub/" && cp -R "$here/db" "$here/placeholders" "$sub/"
  node -e 'const fs=require("fs");const [src,dst,...want]=process.argv.slice(1);const f=JSON.parse(fs.readFileSync(src+"/flow.json"));
    f.states=f.states.filter(s=>want.includes(s.name));fs.writeFileSync(dst+"/flow.json",JSON.stringify(f,null,1));
    const p=JSON.parse(fs.readFileSync(dst+"/web-proof.json"));p.pageChecks.withoutJavaScript=p.pageChecks.withoutJavaScript.filter(s=>want.includes(s));
    fs.writeFileSync(dst+"/web-proof.json",JSON.stringify(p,null,1));' "$here" "$sub" "$@"
}

# The original, once: built from its pin and captured with the whole flow.
if [ ! -d "$work/original-captures" ]; then
  "$here/build-original.sh" "$work/original-dist" > "$work/build-original.log" 2>&1
  bash "$root/scripts/web-proof/capture.sh" "$here" "$work/original-dist" original "$work/original-captures" > "$work/capture-original.log" 2>&1
fi

: > "$work/mutants/results.tsv"
# mutate <name> "<states>" then triples of: <file under port/> <text to find> <replacement> (each text must occur once)
mutate() {
  local name="$1" states="$2" dir="$work/mutants/$1"
  shift 2
  if [ -n "${ONLY:-}" ] && [[ " $ONLY " != *" $name "* ]]; then return 0; fi
  rm -rf "$dir" && mkdir -p "$dir/src"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build --exclude=.react-router .) | tar x -C "$dir/src"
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
  local verdict="error" failing=""
  # shellcheck disable=SC2086
  subpair $states
  if "$here/build-port.sh" "$dir/src" "$dir/dist" > "$dir/build.log" 2>&1 &&
    bash "$root/scripts/web-proof/capture.sh" "$sub" "$dir/dist" port "$dir/captures" > "$dir/capture.log" 2>&1 &&
    bash "$root/scripts/web-proof/compare.sh" "$sub" "$work/original-captures" "$dir/captures" "$dir/judge" > "$dir/judge.log" 2>&1; then
    read -r verdict failing < <(node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1]));
      const bad=r.results.filter(x=>x.status!=="pass").map(x=>x.id);console.log((r.summary.verdict==="pass"?"pass":"fail")+" "+(bad.join(",")||"-"))' "$dir/judge/proof-report.v0.json")
  fi
  cp "$dir/judge/proof-report.v0.json" "$dir/cmp-report.json" 2>/dev/null || tail -5 "$dir"/*.log
  rm -rf "$dir/dist" "$dir/dist.src" "$dir/src"
  printf '%s\t%s\t%s\t%s\n' "$name" "$states" "$verdict" "$failing" | tee -a "$work/mutants/results.tsv"
}

ALL=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).states.map(s=>s.name).join(" "))' "$here/flow.json")
mutate control-unchanged "$ALL" \
  app/root.tsx '  { rel: "stylesheet", href: stylesheet },' '  { rel: "stylesheet", href: stylesheet },'
mutate css-without-url "home login notes note" \
  app/root.tsx 'import stylesheet from "~/tailwind.css?url";' 'import stylesheet from "~/tailwind.css";'
mutate status-dropped login-password-short \
  app/routes/login.tsx '    return data(
      { errors: { email: null, password: "Password is too short" } },
      { status: 400 },
    );' '    return { errors: { email: null, password: "Password is too short" } };'
mutate redirect-to-ignored "login-redirect-to notes" \
  app/routes/login.tsx '  const redirectTo = safeRedirect(formData.get("redirectTo"), "/");' '  const redirectTo = safeRedirect("/", "/");'
mutate not-found-returned note-not-found \
  'app/routes/notes.$noteId.tsx' '    throw data("Not Found", { status: 404 });' '    return { note: null };'
mutate boundary-dropped note-not-found \
  'app/routes/notes.$noteId.tsx' 'export function ErrorBoundary() {' 'export function UnusedErrorBoundary() {'
mutate root-id-renamed "home-signed-in notes" \
  app/utils.ts '  const data = useMatchesData("root");' '  const data = useMatchesData("routes/root");'
mutate logout-get logout \
  app/routes/notes.tsx '<Form action="/logout" method="post">' '<Form action="/logout" method="get">'
mutate active-link-lost note \
  app/routes/notes.tsx '${isActive ? "bg-white" : ""}' '${""}'
mutate list-order-flipped notes \
  app/models/note.server.ts '    orderBy: { updatedAt: "desc" },' '    orderBy: { updatedAt: "asc" },'
mutate empty-text-changed notes-empty \
  app/routes/notes.tsx '<p className="p-4">No notes yet</p>' '<p className="p-4">No notes</p>'
mutate save-moved new-note \
  app/routes/notes.new.tsx '      <div className="text-right">' '      <div>'
mutate resource-route-object healthcheck \
  app/routes/healthcheck.tsx '    return new Response("OK");' '    return "OK";'
mutate hydrate-dropped "home login notes note new-note note-created" \
  app/entry.client.tsx 'startTransition(() => {' 'false && startTransition(() => {'
printf 'mutant\tstates\tverdict\tfailing\n'; cat "$work/mutants/results.tsv"
