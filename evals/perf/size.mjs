#!/usr/bin/env node
// Install and download size of built apps.
//
//   node size.mjs --artifacts sizes-in.json --out results/<run>/size.json [--bundletool bundletool.jar --device-spec spec.json]
//
// sizes-in.json: [{ "label": "expo", "platform": "android", "apk": "original.apk", "aab": "original.aab" },
//                 { "label": "swiftui", "platform": "ios", "app": "StreaklyNative.app", "arch": "arm64 simulator" }]
// Android: the APK file size and what is inside it (native libs per ABI, dex, assets, resources), and, with
// bundletool, the download size of the APK set Google Play would serve the device spec (`get-size total`).
// iOS: the .app folder size on disk (du -k) and its main parts. This is not the App Store size: that needs an
// App Store build, thinning and encryption, which a simulator build does not have.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i].replace(/^--/, "");
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith("--")) args[k] = true;
  else {
    args[k] = v;
    i++;
  }
}
const inFile = resolve(args.artifacts);
const base = dirname(inFile);
const items = JSON.parse(readFileSync(inFile, "utf8"));
const run = (cmd, a) => execFileSync(cmd, a, { encoding: "utf8", maxBuffer: 64 << 20 });

function apkParts(apk) {
  const parts = { nativeLibs: {}, dex: 0, assets: 0, res: 0, other: 0, entries: 0 };
  // zipinfo -l: compressed sizes per entry (what the APK file is made of)
  for (const line of run("zipinfo", ["-l", apk]).split("\n")) {
    const m = line.match(/^[-dl][-rwxsStT]+\s+\S+\s+\S+\s+(\d+)\s+\S+\s+(\d+)\s+\S+\s+\S+\s+\S+\s+(.+)$/);
    if (!m) continue;
    const csize = Number(m[2]);
    const name = m[3];
    parts.entries++;
    const lib = name.match(/^lib\/([^/]+)\//);
    if (lib) parts.nativeLibs[lib[1]] = (parts.nativeLibs[lib[1]] ?? 0) + csize;
    else if (/^classes\d*\.dex$/.test(name)) parts.dex += csize;
    else if (name.startsWith("assets/")) parts.assets += csize;
    else if (name.startsWith("res/") || name === "resources.arsc") parts.res += csize;
    else parts.other += csize;
  }
  return parts;
}

function bundleSize(aab) {
  if (!args.bundletool || !args["device-spec"]) return null;
  const dir = mkdtempSync(join(tmpdir(), "rwa-size-"));
  try {
    const apks = join(dir, "set.apks");
    run("java", ["-jar", resolve(args.bundletool), "build-apks", `--bundle=${aab}`, `--output=${apks}`, `--device-spec=${resolve(args["device-spec"])}`]);
    const csv = run("java", ["-jar", resolve(args.bundletool), "get-size", "total", `--apks=${apks}`, `--device-spec=${resolve(args["device-spec"])}`]);
    const [, row] = csv.trim().split("\n");
    const [min, max] = row.split(",").map(Number);
    return { downloadMinBytes: min, downloadMaxBytes: max };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function appParts(app) {
  const du = (p) => Number(run("du", ["-sk", p]).split("\t")[0]) * 1024;
  const exe = JSON.parse(run("plutil", ["-convert", "json", "-o", "-", join(app, "Info.plist")])).CFBundleExecutable;
  const parts = { totalBytes: du(app), executableBytes: statSync(join(app, exe)).size };
  try {
    parts.frameworksBytes = du(join(app, "Frameworks"));
  } catch {
    parts.frameworksBytes = 0;
  }
  try {
    parts.jsBundleBytes = statSync(join(app, "main.jsbundle")).size;
  } catch {}
  return parts;
}

const out = [];
for (const it of items) {
  if (it.platform === "android") {
    const apk = resolve(base, it.apk);
    out.push({ label: it.label, platform: "android", apkBytes: statSync(apk).size, apk: apkParts(apk), aab: it.aab ? bundleSize(resolve(base, it.aab)) : null });
  } else {
    out.push({ label: it.label, platform: "ios", arch: it.arch, app: appParts(resolve(base, it.app)) });
  }
}
writeFileSync(resolve(args.out), `${JSON.stringify({ date: new Date().toISOString(), deviceSpec: args["device-spec"] ? JSON.parse(readFileSync(resolve(args["device-spec"]), "utf8")) : null, sizes: out }, null, 2)}\n`);
console.log(JSON.stringify(out, null, 2));
