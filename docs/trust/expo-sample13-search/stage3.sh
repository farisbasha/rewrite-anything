#!/bin/bash
# stage3.sh <list>: shallow clone each candidate on this Mac (never install or run) and print facts for requirements 4-8 and the ordering
mkdir -p ~/rwa-local/expogate7/s13/clones && cd ~/rwa-local/expogate7/s13/clones
while read -u 9 n; do d=${n//\//__}
  [ -d $d ] || git clone -q --depth 1 https://github.com/$n $d 2>/dev/null || { echo "$n|clone failed"; continue; }
  cd $d
  src=$(find . -path ./node_modules -prune -o -path ./dist -prune -o -path ./build -prune -o \( -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' -o -name '*.css' \) -print 2>/dev/null | grep -v -E "config\.|\.d\.ts|eslint|/public/" )
  lines=$(cat $src 2>/dev/null | wc -l)
  routes=$(grep -hoE "<Route[^>]*path=|path: *['\"]" $src 2>/dev/null | wc -l)
  alert=$(grep -lE "\b(window\.)?(alert|confirm)\(" $src 2>/dev/null | wc -l)
  font=$(grep -rlE "fonts\.googleapis|fonts\.bunny|use\.typekit" index.html $src 2>/dev/null | wc -l)
  dialog=$(grep -liE "role=.?dialog|modal|<dialog" $src 2>/dev/null | wc -l)
  fetches=$(grep -hoE "\bfetch\(|axios" $src 2>/dev/null | wc -l)
  shell=$(find . -path ./node_modules -prune -o -type f \( -name auth.jsx -o -name toast.jsx -o -name store.jsx -o -name Layout.jsx \) -print 2>/dev/null | xargs -n1 basename 2>/dev/null | sort -u | wc -l | tr -d " ")
  lic=$(ls | grep -iE "^licen[cs]e" | head -1)
  lock=$(ls package-lock.json yarn.lock pnpm-lock.yaml 2>/dev/null | head -1)
  rtl=$(grep -lE "dir=.?rtl" index.html $src 2>/dev/null | wc -l)
  photos=$(grep -rlE "randomuser\.me|pravatar|unsplash|pexels|uifaces|gravatar" $src index.html 2>/dev/null | wc -l)
  echo "$n|lines=$lines|routes=$routes|alert=$alert|font=$font|dialogfiles=$dialog|fetch=$fetches|license=$lic|lock=$lock|rtl=$rtl|photohosts=$photos|shell=$shell"
  cd ..
done 9< "$1"
