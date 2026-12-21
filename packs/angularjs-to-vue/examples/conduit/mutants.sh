#!/usr/bin/env bash
# Seeds the 27 defects of PREREG.md ("Pass criteria"), one at a time, into a copy of the Vue port, captures the states each one
# touches with the proof's own flow steps, and checks whether the structural check, the pixel check with default thresholds and
# the strict pixel check (budget = the noise floor of the original) report it. A control row (the port unchanged, built and judged
# the same way) comes first: it must pass all three, so a "caught" is the defect and not the build.
# Each copy is built with the port's own steps (main.css copied next to index.html, `vite build`). A patch whose text is not
# found stops the script: a defect that was not planted is never scored as missed.
# Reference: the original captured twice by gate.sh (<workdir>/original-captures/<device>), or captured here.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir> [device]     Result: <workdir>/mutants/results.tsv
#        MUTANTS_BUILD_ONLY=1 ./mutants.sh <workdir>   plants and builds every defect, judges nothing (a check of this script)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
build_only="${MUTANTS_BUILD_ONLY:-0}"
[ "$build_only" = 1 ] || RWA="${RWA:?set RWA to dist/src/cli.js}"
device="${2:-desktop-1280}"
PORT=${PORT:-18095}
export WEB_PROOF_API="http://127.0.0.1:$PORT" VITE_API_HOST="http://127.0.0.1:$PORT"
orig="$work/original-captures/$device"
mkdir -p "$work/mutants"

# the flow of one mutant = the states of the proof's flow it names, unchanged
subflow() { node -e 'const f=require(process.argv[1]);const want=process.argv.slice(3);f.states=f.states.filter(s=>want.includes(s.name));require("fs").writeFileSync(process.argv[2],JSON.stringify(f))' "$here/flow.json" "$@"; }

if [ "$build_only" != 1 ]; then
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
fi

# one install of the port's dependencies, shared by every mutant (a symlink, never copied)
base="$work/mutants/base"
if [ ! -d "$base/node_modules" ]; then
  rm -rf "$base" && mkdir -p "$base"
  (cd "$here/port" && tar c --exclude=node_modules --exclude=dist --exclude=public .) | tar x -C "$base"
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
  (cd "$base" && tar c --exclude=node_modules --exclude=dist --exclude=public .) | tar x -C "$dir/src-copy"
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
  if ! (cd "$dir/src-copy" && ln -s "$base/node_modules" node_modules && mkdir -p public && cp "$here/assets/main.css" public/main.css && npx --no-install vite build) >"$dir/build.log" 2>&1; then
    printf '%s\t%s\tbuild-error\tbuild-error\tbuild-error\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"
    defect_logs "$dir"
    return 0
  fi
  if [ "$build_only" = 1 ]; then
    printf '%s\t%s\tbuilt\n' "$name" "$states" | tee -a "$work/mutants/results.tsv"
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
mutant control-unchanged "home article editor-filled login-invalid reload-signed-in"; judge
# ---- template, classes, filters, whitespace: a page load shows them
mutant text-changed home; patch $S/home/HomePage.vue 'Global Feed
' 'Global Feeds
'; judge
mutant element-missing home; patch $S/components/article-helpers/ArticlePreview.vue '<span>Read more...</span>' ''; judge
mutant outline-class-swapped home; patch $S/components/buttons/FavoriteBtn.vue "'btn-outline-primary': !article.favorited" "'btn-outline-secondary': !article.favorited"; judge
mutant lowercase-dropped home; patch $S/layout/AppHeader.vue '{{ lowercase(appName) }}' '{{ appName }}'; judge
mutant nbsp-removed home-signed-in; patch $S/layout/AppHeader.vue '<i class="ion-compose"></i>&nbsp;New Article' '<i class="ion-compose"></i>New Article'; judge
mutant buttons-whitespace-dropped article; patch $S/article/ArticleActions.vue '<FollowBtn :user="article.author" />
    <FavoriteBtn' '<FollowBtn :user="article.author" /><FavoriteBtn'; judge
# the error object iterated in sorted key order instead of the API's order
mutant errors-sorted register-invalid; patch $S/components/ListErrors.vue 'v-for="(fieldErrors, field) in errors"' 'v-for="(fieldErrors, field) in (errors && Object.fromEntries(Object.keys(errors).sort().map((k) => [k, errors[k]])))"'; judge
# ---- events, lists, the interceptor: only a scripted step shows them
mutant enter-adds-no-tag editor-filled; patch $S/editor/EditorPage.vue '$event.keyCode == 13 && addTag()' '$event.keyCode == 32 && addTag()'; judge
mutant page-offset-wrong home-page-2; patch $S/components/article-helpers/ArticleList.vue 'props.limit * (ctrl.listConfig.currentPage - 1)' 'props.limit * ctrl.listConfig.currentPage'; judge
mutant login-errors-dropped login-invalid; patch $S/auth/AuthPage.vue 'ctrl.errors = err.data.errors;' ''; judge
mutant favorite-no-redirect favorite-signed-out; patch $S/components/buttons/FavoriteBtn.vue "    go('app.register');
    return;" '    return;'; judge
mutant follow-no-redirect follow-signed-out; patch $S/components/buttons/FollowBtn.vue "    go('app.register');
    return;" '    return;'; judge
mutant token-header-missing home-signed-in; patch $S/services/http.js "  if (url.indexOf(AppConstants.api) === 0 && JWT.get()) {
    reqHeaders.Authorization = 'Token ' + JWT.get();
  }" ''; judge
# the list takes its configuration once, at creation, and does not follow a new one ($broadcast('setListTo') not ported)
mutant list-ignores-new-config global-feed-signed-in; patch $S/components/article-helpers/ArticleList.vue 'watch(() => props.listConfig, setListTo, { immediate: true });' 'setListTo(props.listConfig);'; judge
# the <a href=""> tabs and tags without the default action cancelled
mutant click-not-prevented home-tag
patch $S/home/HomePage.vue '@click.prevent="changeList({ type: '"'all'"', filters: { tag: tagName } })"' '@click="changeList({ type: '"'all'"', filters: { tag: tagName } })"'
patch $S/home/HomePage.vue '@click.prevent="changeList({ type: '"'feed'"' })"' '@click="changeList({ type: '"'feed'"' })"'
patch $S/home/HomePage.vue '@click.prevent="changeList({ type: '"'all'"' })"' '@click="changeList({ type: '"'all'"' })"'
judge
# ---- resolves, guards, routing
mutant settings-guard-missing settings-signed-out; patch $S/router/index.js "meta: { state: 'app.settings', title: 'Settings', resolve: { auth: () => user().ensureAuthIs(true) } }," "meta: { state: 'app.settings', title: 'Settings' },"; judge
mutant reverse-guard-missing login-signed-in; patch $S/router/index.js "meta: { state: 'app.login', title: 'Sign in', resolve: { auth: () => user().ensureAuthIs(false) } }," "meta: { state: 'app.login', title: 'Sign in' },"; judge
# the route entered before the stored token is checked: the abstract state's verifyAuth() is started but not awaited, and the
# guard reads the user as it is at that moment
mutant app-resolve-not-awaited reload-signed-in
patch $S/router/index.js "resolve: { auth: () => user().verifyAuth() }" "resolve: { auth: () => void user().verifyAuth() }"
patch $S/stores/user.js 'return this.verifyAuth().then((authValid) => {' 'return Promise.resolve(!!this.current).then((authValid) => {'
judge
mutant editor-slug-ignored editor-edit-own; patch $S/router/index.js '            if (params.slug) {' '            if (false && params.slug) {'; judge
mutant new-article-active-exact editor-edit-own; patch $S/layout/AppHeader.vue ":class=\"{ active: active('app.editor') }\"" ":class=\"{ active: active('app.editor') && !route.params.slug }\""; judge
mutant otherwise-missing unknown-route-deep; patch $S/router/index.js "    { path: '/:pathMatch(.*)*', redirect: '/' },
" ''; judge
mutant date-format-default article; patch $S/lib/filters.js "MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear()" "d.toLocaleDateString('en-US')"; judge
# ---- forms, ng-show
mutant comment-box-kept article-signed-in-comment; patch $S/article/ArticlePage.vue '      ctrl.comments.unshift(comment);
      resetCommentForm();' '      ctrl.comments.unshift(comment);
      ctrl.commentForm.isSubmitting = false;'; judge
mutant own-profile-missed profile-favorites-signed-in; patch $S/profile/ProfilePage.vue 'ctrl.isUser = User.current.username === ctrl.profile.username;' 'ctrl.isUser = false;'; judge
# ---- expected misses
# the hidden error list removed with v-if instead of hidden with the ng-hide class
mutant hidden-node-removed login; patch $S/components/ListErrors.vue '<ul class="error-messages" :class="{ '"'ng-hide'"': !errors }">' '<ul class="error-messages" v-if="errors">'; judge
# the article fetched by the page once it is mounted, not by the route's resolve before the route is entered
mutant resolve-to-mounted article
patch $S/router/index.js "        state: 'app.article',
        title: 'Article',
        ownParams: ['slug'],
        resolve: {" "        state: 'app.article',
        title: 'Article',
        ownParams: ['slug'],
        notResolved: {"
patch $S/article/ArticlePage.vue "import { reactive } from 'vue';" "import { onMounted, reactive } from 'vue';
import { Articles } from '../services/articles.js';"
patch $S/article/ArticlePage.vue '  article: route.meta.$locals.article,' '  article: null,'
patch $S/article/ArticlePage.vue 'setPageTitle(ctrl.article.title);' 'onMounted(async () => {
ctrl.article = await Articles.get(route.params.slug);
setPageTitle(ctrl.article.title);'
patch $S/article/ArticlePage.vue 'Comments.getAll(ctrl.article.slug).then((comments) => (ctrl.comments = comments));' 'Comments.getAll(ctrl.article.slug).then((comments) => (ctrl.comments = comments));
});'
patch $S/article/ArticlePage.vue '<template><div class="article-page">' '<template><div class="article-page" v-if="ctrl.article">'
judge
# raw HTML in the markdown passed through to v-html (sanitize: true dropped)
mutant markdown-unsanitised article
patch $S/lib/markdown.js '      return htmlBlocksToParagraphs(tokens);' '      return tokens;'
patch $S/lib/markdown.js '    html({ text }) {
      return escape03(text);' '    html({ text }) {
      return text;'
judge
printf 'mutant\tstates\tstructural\tpixel-default\tpixel-strict\n'; cat "$work/mutants/results.tsv"
