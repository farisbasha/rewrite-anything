#!/bin/sh
# The "after tuning" iOS steps that need no source change, applied the same way to any built .app:
#   strip debug and local symbols from the executable and every embedded framework (what an App Store archive does
#   with STRIP_INSTALLED_PRODUCT), give the copy its own bundle id (".tuned") so it installs next to the straight
#   build, and sign it again (ad hoc; simulator only).
# Usage: tune-ios.sh <in.app> <out-dir>      -> <out-dir>/<same name>.app
set -eu
IN=$(cd "$1" && pwd); mkdir -p "$2"; OUT="$(cd "$2" && pwd)/$(basename "$IN")"
rm -rf "$OUT" && cp -R "$IN" "$OUT"
PL="$OUT/Info.plist"
EXE=$(plutil -extract CFBundleExecutable raw "$PL")
BID=$(plutil -extract CFBundleIdentifier raw "$PL")
plutil -replace CFBundleIdentifier -string "$BID.tuned" "$PL"
xcrun strip -S -x "$OUT/$EXE"
if [ -d "$OUT/Frameworks" ]; then
  for f in "$OUT"/Frameworks/*.framework; do
    [ -d "$f" ] || continue
    b="$f/$(plutil -extract CFBundleExecutable raw "$f/Info.plist")"
    xcrun strip -S -x "$b"
    codesign -s - --force "$f" >/dev/null 2>&1
  done
  for d in "$OUT"/Frameworks/*.dylib; do
    [ -f "$d" ] || continue
    xcrun strip -S -x "$d"
    codesign -s - --force "$d" >/dev/null 2>&1
  done
fi
codesign -s - --force "$OUT" >/dev/null 2>&1
echo "$BID.tuned $OUT"
