#!/usr/bin/env bash
# Seeds the defects of PREREG.md ("Pass criteria"), one at a time, into a copy of the Vue port, captures the states each one
# touches with the proof's own flow steps, and checks whether the structural check, the pixel check with default thresholds and
# the strict pixel check (budget = the noise floor of the original) report it. A control row (the port unchanged, built and judged
# the same way) comes first: it must pass all three, so a "caught" is the defect and not the build.
# Each copy is built with the port's own steps minus the type check (fetch the logo, `vite build`): a defect is a change a
# person could ship, and some of them do not type-check on purpose.
# Reference: the original captured twice by gate.sh (<workdir>/original-captures/<device>), or captured here.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir> [device]     Result: <workdir>/mutants/results.tsv
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
device="${2:-desktop-1280}"
PORT=${PORT:-18095}
export WEB_PROOF_API="http://127.0.0.1:$PORT" VITE_API_HOST="http://127.0.0.1:$PORT"
orig="$work/original-captures/$device"
mkdir -p "$work/mutants"

# the flow of one mutant = the states of the proof's flow it names, unchanged
subflow() { node -e 'const f=require(process.argv[1]);const want=process.argv.slice(3);f.states=f.states.filter(s=>want.includes(s.name));require("fs").writeFileSync(process.argv[2],JSON.stringify(f))' "$here/flow.json" "$@"; }

node "$here/mock-api/server.mjs" "$PORT" >/dev/null & mock=$!
trap 'kill $mock' EXIT
sleep 1
if [ ! -d "$orig/original-a" ] || [ ! -d "$orig/original-b" ]; then
  [ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
  for run in a b; do
    for attempt in 1 2 3; do
      rm -rf "$orig/original-$run"
      node "$RWA" web capture "$work/original-dist" --flow "$here/flow.json" --device "$device" --out "$orig/original-$run" >/dev/null && break
      [ "$attempt" = 3 ] && exit 1
    done
  done
fi

# one install of the port's dependencies, shared by every mutant (a symlink, never copied)
base="$work/mutants/base"
if [ ! -d "$base/node_modules" ]; then
  rm -rf "$base" && mkdir -p "$base"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=dist .) | tar x -C "$base"
  (cd "$base" && npm ci --silent --no-audit --no-fund)
fi

verdict() {
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("error" if any(v.get("notCaptured") and v.get("notLoaded")!="port" for v in d.values()) else "blank" if any(v.get("notCaptured") for v in d.values()) else "fail" if any(v["verdict"]=="fail" for v in d.values()) else "pass")' || echo error
}
. "$here/../../../../scripts/web-proof/mutants-lib.sh"

# mutant <name> "<states>": a fresh copy of the port; then `patch` it one or more times; then `judge`
name='' states='' dir=''
mutant() {
  name="$1" states="$2" dir="$work/mutants/$1"
  rm -rf "$dir" && mkdir -p "$dir/src-copy"
  (cd "$base" && tar c --exclude=node_modules --exclude=dist .) | tar x -C "$dir/src-copy"
}
patch() { # file, text to find (must occur), replacement (first occurrence)
  python3 - "$dir/src-copy/$1" "$2" "$3" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert a in s, f"pattern not found in {p}: {a!r}"
open(p, "w").write(s.replace(a, b, 1))
PY
}
judge() {
  if ! (cd "$dir/src-copy" && ln -s "$base/node_modules" node_modules && node scripts/fetch-assets.mjs && npx --no-install vite build) >"$dir/build.log" 2>&1; then
    printf '%s\t%s\tbuild-error\tbuild-error\tbuild-error\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"
    defect_logs "$dir"
    return 0
  fi
  # shellcheck disable=SC2086
  subflow "$dir/flow.json" $states
  for attempt in 1 2 3; do
    node "$RWA" web capture "$dir/src-copy/dist" --flow "$dir/flow.json" --device "$device" --out "$dir/out" >"$dir/capture.log" 2>&1 && break
    [ "$attempt" = 3 ] && { printf '%s\t%s\terror\terror\terror\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"; defect_logs "$dir"; return 0; }
  done
  local s p q
  s=$(verdict_of s "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --noise "$orig/original-a,$orig/original-b")
  p=$(verdict_of p "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --tolerant)
  q=$(verdict_of q "$orig/original-a" "$dir/out" --flow "$dir/flow.json" --pixel --device "$device" --noise "$orig/original-a,$orig/original-b")
  printf '%s\t%s\t%s\t%s\t%s\n' "$name" "$states" "$s" "$p" "$q" | tee -a "$work/mutants/results.tsv"
}

S=src
: > "$work/mutants/results.tsv"
mutant control-unchanged "home editor-filled login-invalid reload-signed-in"; judge
# ---- template, classes, whitespace: a page load shows them
mutant text-changed home; patch $S/pages/Home.vue 'Global Feed
' 'Global Feeds
'; judge
mutant element-missing home; patch $S/components/ArticlePreview.vue '<span>Read more...</span>' ''; judge
mutant outline-class-swapped home; patch $S/components/FavoriteButton.vue "'btn-outline-primary': !article.favorited" "'btn-outline-secondary': !article.favorited"; judge
mutant nbsp-removed home-signed-in; patch $S/components/Header.vue '<i class="ion-compose"></i>&nbsp;New Article' '<i class="ion-compose"></i>New Article'; judge
mutant space-kept home; patch $S/components/FavoriteButton.vue '<i class="ion-heart"></i><slot />' '<i class="ion-heart"></i> <slot />'; judge
mutant errors-sorted editor-invalid; patch $S/lib/pipes.ts 'Object.keys(e.errors || {}).map' 'Object.keys(e.errors || {}).sort().map'; judge
# ---- events, lists, interceptors, streams: only a scripted step shows them
mutant enter-adds-no-tag editor-filled; patch $S/pages/Editor.vue '@keyup.enter="addTag()"' '@keyup.space="addTag()"'; judge
mutant page-offset-wrong home-page-2; patch $S/components/ArticleList.vue 'props.limit * (page.value - 1)' 'props.limit * page.value'; judge
mutant login-errors-dropped login-invalid; patch $S/pages/Auth.vue '    errors.value = err as Errors;
    isSubmitting.value = false;' '    isSubmitting.value = false;'; judge
mutant favorite-no-redirect favorite-signed-out; patch $S/components/FavoriteButton.vue "    void router.push('/register');
" ''; judge
mutant token-header-missing your-feed; patch $S/api/http.ts 'if (token) headers.Authorization = `Token ${token}`;' ''; judge
# ---- guards and the initializer
mutant guard-missing settings-signed-out; patch $S/router.ts "component: () => import('./pages/Settings.vue'), beforeEnter: requireAuth" "component: () => import('./pages/Settings.vue')"; judge
mutant reverse-guard-missing login-signed-in; patch $S/router.ts "{ path: '/login', component: Auth, beforeEnter: requireGuest }" "{ path: '/login', component: Auth }"; judge
mutant initializer-not-awaited reload-signed-in; patch $S/main.ts '  await useUserStore().init();' '  void useUserStore().init();'; judge
# ---- forms
mutant novalidate-missing login-bad-email; patch $S/pages/Auth.vue '<form novalidate @submit.prevent="submitForm()">' '<form @submit.prevent="submitForm()">'; judge
mutant required-trims register-blank-password; patch $S/lib/validators.ts 'export const required = (v: string | null | undefined) => !isEmpty(v);' 'export const required = (v: string | null | undefined) => !isEmpty(v?.trim());'; judge
mutant home-active-everywhere settings-filled; patch $S/components/Header.vue '<NavLink class="nav-link" to="/" active exact>' '<NavLink class="nav-link" to="/" active>'; judge
# the header copies the store's values once when it is created, instead of reading the store in the template
mutant header-reads-once home-signed-in; patch $S/components/Header.vue 'const user = useUserStore();' 'const store = useUserStore();
const user = { authState: store.authState, currentUser: store.currentUser };'; judge
mutant date-format-default article; patch $S/lib/pipes.ts "new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })" "new Date(iso).toLocaleDateString('en-US')"; judge
mutant comment-box-kept article-signed-in-comment; patch $S/pages/Article.vue "    commentControl.value = '';
" ''; judge
mutant own-profile-missed profile-own-signed-in; patch $S/pages/Profile.vue 'isUser.value = p.username === user?.username;' 'isUser.value = false;'; judge
mutant markdown-unsanitised article; patch $S/lib/pipes.ts 'return DOMPurify.sanitize(await marked.parse(content));' 'return await marked.parse(content);'; judge
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\n'; cat "$work/mutants/results.tsv"
