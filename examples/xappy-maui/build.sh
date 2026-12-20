#!/usr/bin/env bash
# Builds the .NET MAUI port of Xappy for the proof: a Release APK for the x86_64 emulator at
# app/bin/Release/net10.0-android/android-x64/dev.rewriteanything.xappy_maui-Signed.apk.
# Fonts, images, Android assets and launcher icons are not committed: they are copied from the pinned original
# (MIT, LICENSE-original). The .NET SDK and the maui-android workload are installed pinned when DOTNET_ROOT has no SDK.
# RWA_DEFECT=<id> builds a planted defect of defects.json (it sets the MSBuild constant RWA_DEFECT_<ID>).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SOURCE_REPO="${XAPPY_SOURCE_REPO:-https://github.com/davidortinau/Xappy}"
SOURCE_SHA="${XAPPY_SOURCE_SHA:-9298c62d504fe053e01c6c3c243e3ec3975c210d}"
DOTNET_VERSION=10.0.405
WORK="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/xappy-port"
mkdir -p "$WORK"

# the original's resources
ORIG="$WORK/original"
if [ ! -d "$ORIG/.git" ]; then
  git clone --quiet "$SOURCE_REPO" "$ORIG"
fi
git -C "$ORIG" checkout --quiet "$SOURCE_SHA"
A="$HERE/app"
mkdir -p "$A/Resources/Fonts" "$A/Resources/Images/toolbox" "$A/Resources/Raw" "$A/Platforms/Android/Assets"
cp "$ORIG"/Xappy/Xappy/Resources/Fonts/* "$A/Resources/Fonts/"
cp "$ORIG"/Xappy/Xappy/Resources/Images/*.* "$A/Resources/Images/"
cp "$ORIG"/Xappy/Xappy/Resources/Images/toolbox/* "$A/Resources/Images/toolbox/"
# MAUI image names are lower-case letters, digits and underscores (Android resource names): the one hyphenated file
mv -f "$A/Resources/Images/xamarin-forms-ui.svg" "$A/Resources/Images/xamarin_forms_ui.svg"
for f in guitar1.jpg guitar2.jpg guitar3.jpg login.json xamarin.json fontawesome.otf; do
  cp "$ORIG/Xappy/Xappy.Android/Assets/$f" "$A/Platforms/Android/Assets/"
done
# SKLottieView reads its animation as a MAUI asset
cp "$ORIG/Xappy/Xappy.Android/Assets/login.json" "$A/Resources/Raw/"
for d in "$ORIG"/Xappy/Xappy.Android/Resources/mipmap-*dpi; do
  mkdir -p "$A/Platforms/Android/Resources/$(basename "$d")"
  cp "$d/icon.png" "$A/Platforms/Android/Resources/$(basename "$d")/icon.png"
done

# .NET SDK and workload, pinned
if ! command -v dotnet > /dev/null || ! dotnet --list-sdks | grep -q "^$DOTNET_VERSION "; then
  export DOTNET_ROOT="$WORK/dotnet"
  if [ ! -x "$DOTNET_ROOT/dotnet" ]; then
    curl -fsSL --retry 5 --retry-all-errors -o "$WORK/dotnet-install.sh" https://dot.net/v1/dotnet-install.sh
    bash "$WORK/dotnet-install.sh" --version "$DOTNET_VERSION" --install-dir "$DOTNET_ROOT" > /dev/null
  fi
  export PATH="$DOTNET_ROOT:$PATH"
fi
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
dotnet workload list | grep -q maui-android || dotnet workload install maui-android > /dev/null

DEFINE=""
if [ -n "${RWA_DEFECT:-}" ]; then
  DEFINE="RWA_DEFECT_$(echo "$RWA_DEFECT" | cut -d- -f1 | tr '[:lower:]' '[:upper:]')"
  echo "planted defect: $RWA_DEFECT ($DEFINE)"
fi
SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
cd "$A"
dotnet build -c Release -f net10.0-android -nologo -v:q -clp:ErrorsOnly \
  ${SDK_DIR:+-p:AndroidSdkDirectory="$SDK_DIR"} ${JAVA_HOME_17_X64:+-p:JavaSdkDirectory="$JAVA_HOME_17_X64"} \
  ${DEFINE:+-p:RwaDefect="$DEFINE"} -p:EmbedAssembliesIntoApk=true
ls -la bin/Release/net10.0-android/android-x64/*-Signed.apk
