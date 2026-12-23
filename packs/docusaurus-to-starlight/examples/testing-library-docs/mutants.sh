#!/usr/bin/env bash
# The twelve planted defects of the pre-registration (proof/PREREG.md, "Planted defects"), one at a time, in a copy of the
# Starlight port, the same patches as the content proof's table (examples/api-docusaurus-to-starlight/rig/mutants.json):
# each copy is built by build-port.sh, captured on both viewports by capture.sh and judged against the original's captures by compare.sh, as the proof does. The original is built and captured once, first.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>       (the hosted workflow "Web seeded defects" runs exactly this)
# Writes <workdir>/mutants/results.tsv: defect, then pass|fail per check (structure, pixel, console) and the failing states.
# The first row, `none`, is the unchanged port: a defect is caught only by the failures it adds to that row (DEFECTS.md). A copy
# that does not build, or whose capture stops (a flow step finds nothing to tap), gets the row `build-error` or `capture-error`
# with the end of its log, and the next defect runs: the proof itself would stop there.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
work="$(mkdir -p "${1:?workdir}" && cd "$1" && pwd)"
export RWA="${RWA:?set RWA to dist/src/cli.js}"
m="$work/mutants"
mkdir -p "$m"
[ -f "$work/original-dist/index.html" ] || "$here/build-original.sh" "$work/original-dist" > "$m/build-original.log" 2>&1
[ -d "$work/original-captures" ] || "$root/scripts/web-proof/capture.sh" "$here" "$work/original-dist" original "$work/original-captures" > "$m/capture-original.log" 2>&1

: > "$m/results.tsv"
mutate() { # name, file (under the port), text to find (must occur once), replacement
  local name="$1" file="$2" from="$3" to="$4" d="$m/$1"
  rm -rf "$d" && mkdir -p "$d/src"
  (cd "$here/port" && tar c --exclude=./node_modules --exclude=./dist --exclude=./.astro --exclude=./original --exclude=./public --exclude=./src/generated --exclude=./src/content/docs/docs --exclude=./src/content/blog --exclude=./src/assets .) | tar x -C "$d/src"
  if [ -n "$file" ]; then
    python3 - "$d/src/$file" "$from" "$to" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"expected one {a!r} in {p}"
open(p, "w").write(s.replace(a, b))
PY
  fi
  if ! bash "$here/build-port.sh" "$d/src" "$d/dist" > "$d/build.log" 2>&1; then
    printf '%s\tbuild-error\t\t\t%s\n' "$name" "$(tail -3 "$d/build.log" | tr '\t\n' '  ')" | tee -a "$m/results.tsv"
    rm -rf "$d/src" "$d/dist"
    return 0
  fi
  if ! bash "$root/scripts/web-proof/capture.sh" "$here" "$d/dist" port "$d/captures" > "$d/capture.log" 2>&1; then
    printf '%s\tcapture-error\t\t\t%s\n' "$name" "$(tail -3 "$d/capture.log" | tr '\t\n' '  ')" | tee -a "$m/results.tsv"
    rm -rf "$d/src" "$d/dist"
    return 0
  fi
  bash "$root/scripts/web-proof/compare.sh" "$here" "$work/original-captures" "$d/captures" "$d/judge" > "$d/judge.log" 2>&1 || true
  python3 - "$name" "$d/judge" <<'PY' | tee -a "$m/results.tsv"
import json, os, sys
name, judge = sys.argv[1:3]
row, failed = [name], set()
for check in ("structural", "pixel", "console"):
    bad = []
    for device in sorted(os.listdir(judge)):
        f = os.path.join(judge, device, check + ".json")
        if os.path.isfile(f):
            bad += [f"{s}@{device}" for s, v in json.load(open(f))["states"].items() if v["verdict"] == "fail"]
    failed |= {f"{s} ({check})" for s in bad}
    row.append("fail" if bad else "pass")
print("\t".join(row + [", ".join(sorted(failed))]))
PY
  rm -rf "$d/src" "$d/dist"
}

mutate none '' '' ''
mutate admonition-type-lost scripts/convert.mjs $'  caution: [\'caution\', undefined],' $'  caution: [\'note\', undefined],'
mutate admonition-title-lost scripts/convert.mjs $'      const title = a[3].trim() || label;' $'      const title = label;'
mutate sidebar-order-changed scripts/convert.mjs $'  return { label, collapsed: true, items: items.map(item) };' $'  return { label, collapsed: true, items: (label === \'Getting Started\' ? [items[1], items[0], ...items.slice(2)] : items).map(item) };'
mutate sidebar-collapsed-lost scripts/convert.mjs $'    return { label: it.label, collapsed: it.collapsed !== false, items: it.items.map(item) };' $'    return { label: it.label, collapsed: it.label === \'Core API\' ? false : it.collapsed !== false, items: it.items.map(item) };'
mutate heading-ids-changed astro.config.mjs $'  markdown: { smartypants: false },' $'  markdown: { smartypants: false, processor: (await import(\'@astrojs/markdown-satteri\')).satteri({ hastPlugins: [{ name: \'other-slugger\', element: { filter: [\'h2\', \'h3\', \'h4\', \'h5\', \'h6\'], visit(node, ctx) { ctx.setProperty(node, \'id\', ctx.textContent(node).toLowerCase().trim().replace(/[^a-z0-9]+/g, \'_\')); } } }] }) },'
mutate broken-internal-link scripts/convert.mjs $'    if (!mdLink.startsWith(\'./\') && !mdLink.startsWith(\'../\')) sources.push(docsRoot, original);\n' $'    if (mdLink.startsWith(\'/\')) sources.push(docsRoot, original);\n'
mutate code-language-lost scripts/convert.mjs $'  text = jsxStyle(text);\n' $'  text = jsxStyle(text).replace(/^(\\s*)```[\\w-]+/gm, \'$1```\');\n'
mutate tab-default-changed scripts/convert.mjs $'      if (def && list.length && list[0].value !== def) console.warn(`tabs: defaultValue ${def} is not the first tab`);\n' $''
mutate address-case-lost scripts/convert.mjs $'    slug: doc.url.slice(1),' $'    slug: doc.url.slice(1).toLowerCase(),'
mutate id-address-lost scripts/convert.mjs $'  else url = `/docs/${id}`;' $'  else url = `/docs/${dir ? `${dir}/` : \'\'}${path.posix.basename(rel).replace(/\\.mdx?$/, \'\')}`;'
mutate theme-not-kept src/components/ThemeToggle.astro $'localStorage.setItem(key, next);' $'void key;'
mutate not-found-default package.json $'"build": "node scripts/convert.mjs && astro build"' $'"build": "node scripts/convert.mjs && rm src/content/docs/404.md && astro build"'
echo "defect	structural	pixel	console	failing"
cat "$m/results.tsv"
