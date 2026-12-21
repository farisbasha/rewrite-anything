#!/usr/bin/env bash
# Plant the defects of proof/PREREG.md ("Planted defects"), one at a time, in a copy of the Svelte port, and check that the
# structural check, the pixel check with the default thresholds and the strict pixel check (budget = the noise floor of the
# original) each report them. The flow is the whole flow of the proof (every state, in order, the mock reset before each capture
# run), on the desktop viewport. The reference is the original captured twice: reuses <workdir>/original-captures when gate.sh
# made them, builds and captures the original itself if not.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>     Result: <workdir>/mutants/results.tsv
# Needs node 22, git, npm, Chrome and `rwa` built, like gate.sh. Both apps are built with WEB_PROOF_API=http://127.0.0.1:$PORT.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
RWA="${RWA:?set RWA to dist/src/cli.js}"
PORT=${PORT:-18095}
export WEB_PROOF_API="http://127.0.0.1:$PORT"
export VITE_WEB_PROOF_API="$WEB_PROOF_API"
device=desktop-1280
flow="$here/flow.json"
orig="$work/original-captures/$device"
ref="$orig/original-a"
mkdir -p "$work/mutants"

node "$here/mock-api/server.mjs" "$PORT" >/dev/null & mock=$!
trap 'kill $mock' EXIT
sleep 1
reset() { WEB_PROOF_API="$WEB_PROOF_API" "$here/reset.sh" >/dev/null; }

capture() { # built dir, out dir: the whole flow, from fresh mock data, up to three tries (a late third-party font)
  for attempt in 1 2 3; do
    reset
    rm -rf "$2"
    node "$RWA" web capture "$1" --flow "$flow" --device $device --out "$2" --console >/dev/null && return 0
  done
  return 1
}
# A mutant whose flow stops part-way (a step finds nothing to tap) still has the states before it: those are judged, and the judge
# fails the states that are missing, as the proof does. Only a capture with no state at all is an `error`. The first hosted runs
# (50692454292, 50701014407) scored auth-not-reactive `error` because this function treated any missing state as a failed capture.
capture_mutant() {
  capture "$@" && return 0
  ls "$2"/*.png >/dev/null 2>&1
}

# The reference: the original, captured twice (the second capture is the noise pair).
if [ ! -d "$orig/original-a" ] || [ ! -d "$orig/original-b" ]; then
  [ -d "$work/original-dist" ] || "$here/build-original.sh" "$work/original-dist"
  capture "$work/original-dist" "$orig/original-a"
  capture "$work/original-dist" "$orig/original-b"
fi

# one install of the port's dependencies, linked into every mutant
base="$work/mutants/base"
if [ ! -d "$base/node_modules" ]; then
  rm -rf "$base" && mkdir -p "$base"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build --exclude=.svelte-kit .) | tar x -C "$base"
  (cd "$base" && npm ci --silent)
fi

verdict() { # compare command output (json) -> pass|fail over every state. The original's captures are complete (the script stops
  # otherwise), so a state missing here is missing on the port's side, and the judge's own verdict for it (fail) is kept.
  python3 -c 'import json,sys; d=json.load(sys.stdin)["states"]; print("fail" if any(v["verdict"]=="fail" for v in d.values()) else "blank" if any(v.get("notCaptured") for v in d.values()) else "pass")' || echo error
}

. "$here/../../../../scripts/web-proof/mutants-lib.sh"

mutate() { # name, file, then pairs of: text to find, text to put in its place   (ONLY="a b" runs just those, keeps other rows)
  local name="$1" file="$2"; shift 2
  [ -z "${ONLY:-}" ] || [[ " $ONLY " == *" $name "* ]] || return 0
  [ -z "${ONLY:-}" ] || sed -i "/^$name\t/d" "$work/mutants/results.tsv"
  local dir="$work/mutants/$name"
  rm -rf "$dir" && mkdir -p "$dir/src-copy"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=build --exclude=.svelte-kit .) | tar x -C "$dir/src-copy"
  python3 - "$dir/src-copy/$file" "$@" <<'PY'
import sys
p, pairs = sys.argv[1], sys.argv[2:]
s = open(p).read()
for a, b in zip(pairs[0::2], pairs[1::2]):
    assert s.count(a) == 1, f"pattern not found once in {p}: {a}"
    s = s.replace(a, b, 1)
open(p, "w").write(s)
PY
  if ! (cd "$dir/src-copy" && ln -s "$base/node_modules" node_modules && npx vite build) >"$dir/build.log" 2>&1 \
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
L=src/lib; C=src/lib/components; A='src/routes/(app)'
# control: the port unchanged; it must pass all three checks
mutate control-unmodified $L/link.js 'export const href' 'export const href'
mutate offset-times-limit $L/services/getArticles.js \
  'global: `api/articles?limit=${limit}&&offset=${page}`' 'global: `api/articles?limit=${limit}&&offset=${page * limit}`'
mutate list-effect-untracked $L/articles.svelte.js \
  "import { useAuth }" "import { untrack } from 'svelte';
import { useAuth }" \
  'const { location, tabName, tagName, username } = args();' 'const { location, tabName, tagName, username } = untrack(args);'
mutate active-page-stuck $C/ArticlesPagination.svelte '    selected = next;
' ''
mutate auth-not-reactive $L/context/auth.svelte.js \
  'const auth = $state(structuredClone(loggedIn || authState));' 'const auth = structuredClone(loggedIn || authState);'
mutate feed-tab-global $L/context/feed.svelte.js \
  "tabName: auth.isAuth ? 'feed' : 'global'," "tabName: 'global'," \
  "    feed.tabName = isAuth ? 'feed' : 'global';" ''
mutate tab-effect-dropped $L/context/feed.svelte.js "    feed.tabName = isAuth ? 'feed' : 'global';" ''
mutate logout-keeps-user $C/DropdownMenu.svelte 'auth.setAuthState(userLogout);' 'userLogout();'
mutate editor-guard-dropped $C/ArticleEditorForm.svelte '    if (!isAuth) {
      redirect();
      return;' '    if (!isAuth) {
      return;'
mutate not-found-in-shell 'src/routes/[...rest]/+page.svelte' \
  "  import Link from '#lib/components/Link.svelte';" "  import Footer from '#lib/components/Footer.svelte';
  import Link from '#lib/components/Link.svelte';
  import Navbar from '#lib/components/Navbar.svelte';" \
  '<div class="not-found">' '<header><Navbar /></header>
<div class="not-found">' \
  '</div>' '</div>
<footer><Footer /></footer>'
mutate missing-article-stays "$A/article/[slug]/+page.svelte" "        navigate('/not-found', { replace: true });" ''
mutate markdown-as-text $C/AuthorInfo.svelte '{@html compiler(author.bio, { forceBlock: true })}' '{author.bio}'
mutate default-avatar-dropped $C/Avatar.svelte 'src={src || avatar}' "src={src || ''}"
mutate login-error-hidden "$A/login/+page.svelte" '    errorMessage = error;' ''
mutate favorite-all-items $C/ArticlesPreview.svelte \
  '(item.slug === article.slug ? { ...item, ...article } : item)' '({ ...item, ...article })'
mutate follow-count-stale $C/AuthorInfo.svelte \
  'author = { ...author, followersCount, following };' 'author = { ...author, following };'
mutate comment-field-kept $C/CommentEditor.svelte "    body = '';" ''
mutate settings-button-kept $C/SettingsForm.svelte '    inactive = true;' ''
mutate trash-on-all-comments $C/CommentList.svelte \
  '{#if auth.isAuth && auth.loggedUser.username === author.username}' '{#if auth.isAuth}'
mutate date-format-gb $L/helpers/dateFormatter.js 'toLocaleDateString("en",' 'toLocaleDateString("en-GB",'
mutate route-state-ignored "$A/article/[slug]/+page.svelte" \
  'let article = $state(untrack(() => ({ ...(routeState(page) || {}) })));' 'let article = $state({});' \
  '    if (state) return;
' ''
[ -z "${EXTRA:-}" ] || . "$EXTRA" # more defects (scripts/web-proof/extra-mutants/)
echo "mutant	structural	pixel	pixel-strict"; cat "$work/mutants/results.tsv"
