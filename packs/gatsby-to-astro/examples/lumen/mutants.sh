#!/usr/bin/env bash
# The ten web defects of the pre-registration (proof/PREREG.md, "Planted defects"), one at a time, in a copy of the Astro
# port: each copy is built by build-port.sh, captured on both viewports by capture.sh and judged against the original's
# captures by compare.sh, as the proof does. The original is built and captured once, first.
# Usage: RWA=... CHROME_BIN=... ./mutants.sh <workdir>       (the hosted workflow "Web seeded defects" runs exactly this)
# Writes <workdir>/mutants/results.tsv: defect, then pass|fail per check (structure, pixel, console) and the failing states.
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
  (cd "$here/port" && tar c --exclude=node_modules --exclude=dist --exclude=.astro --exclude=content .) | tar x -C "$d/src"
  python3 - "$d/src/$file" "$from" "$to" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
assert s.count(a) == 1, f"expected one {a!r} in {p}"
open(p, "w").write(s.replace(a, b))
PY
  bash "$here/build-port.sh" "$d/src" "$d/dist" > "$d/build.log" 2>&1
  bash "$root/scripts/web-proof/capture.sh" "$here" "$d/dist" port "$d/captures" > "$d/capture.log" 2>&1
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

mutate w-per-page src/lib/site.ts 'const limit = config.feedLimit ?? 1;' 'const limit = (config.feedLimit ?? 1) + 1;'
mutate w-date-format src/components/feed/feed.tsx $'              year: "numeric",\n              month: "long",\n            })}' $'              year: "numeric",\n              month: "short",\n            })}'
mutate w-no-tags src/components/post/Post.astro '{tags && tagSlugs && <PostTags tags={tags} tagSlugs={tagSlugs} />}' ''
mutate w-prev-enabled src/components/pagination/pagination.tsx '[styles.disable]: !hasPrevPage,' '[styles.disable]: false,'
mutate w-avatar-square src/components/sidebar-author/sidebar-author.module.scss $'    display: inline-block;\n    border-radius: 50%;' $'    display: inline-block;'
mutate w-theme-not-kept src/hooks/use-theme.ts '      window.localStorage.setItem(themeAtomKey, JSON.stringify(next));' ''
mutate w-default-404 package.json '"build": "astro build"' '"build": "rm src/pages/404.astro && astro build"'
mutate w-tags-by-count src/lib/site.ts '.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))' '.sort(([, a], [, b]) => b - a)'
mutate w-island-static src/components/sidebar-author/SidebarAuthor.astro '<ThemeSwitcher client:load />' '<ThemeSwitcher />'
mutate w-hydration src/components/theme-switcher/theme-switcher.tsx $'  if (!isClient) {\n    return null;\n  }' $'  if (!isClient) {\n    return <span style={{ display: "none" }}>{typeof window === "undefined" ? "server" : "browser"}</span>;\n  }'
echo "defect	structural	pixel	console	failing"
cat "$m/results.tsv"
