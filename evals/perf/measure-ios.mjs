#!/usr/bin/env node
// Launch to settled first screen and memory for two or more iOS apps on one booted SIMULATOR, in alternating order.
//
//   node measure-ios.mjs --udid <sim-udid> --apps apps-ios.json --out results/<run>/ios [--runs 20] [--settle 8]
//
// apps-ios.json: [{ "label": "expo", "bundleId": "com.example", "app": "Original.app" }, ...]
// The apps are installed with `simctl install` (nothing else on the simulator is touched).
//
// One launch:
//   1. `simctl terminate`, then `simctl launch` starts the app; t0 is just before the launch call.
//   2. Screenshots are taken back to back for --settle seconds (`simctl io screenshot --type=bmp`). Each is reduced
//      to a sampled signature (every 8th pixel of every 8th row, status bar rows dropped).
//   3. Time to settled content = end time of the first screenshot that matches the last one (and every later one
//      matches too); the true time lies between the previous screenshot's end (`contentLowerMs`) and that value.
//      When the very first screenshot already matches, the run is `censored`: the time is at most `contentMs`.
//      Resolution: one screenshot interval (reported per run as `intervalMs`). The capture runs on the
//      same Mac as the simulator, the same for every app.
//   4. Memory: `vmmap --summary <pid>` physical footprint of the app process at the end of the window.
// Simulator numbers are the Mac's CPU running an iOS userland: they rank builds, they are not iPhone timings.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";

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
if (!args.udid || !args.apps || !args.out) {
  console.error("usage: measure-ios.mjs --udid <udid> --apps apps-ios.json --out <dir> [--runs 20] [--settle 8]");
  process.exit(2);
}
const appsFile = resolve(args.apps);
const apps = JSON.parse(readFileSync(appsFile, "utf8"));
const runs = Number(args.runs ?? 20);
const settle = Number(args.settle ?? 8);
const out = resolve(args.out);
const udid = args.udid;
mkdirSync(out, { recursive: true });
const simctl = (...a) => execFileSync("xcrun", ["simctl", ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const shot = join(out, ".shot.bmp");

function signature(buf) {
  // BMP: pixel offset at 10, width at 18, height at 22 (negative = top-down), 32 or 24 bits at 28
  const off = buf.readUInt32LE(10);
  const w = buf.readInt32LE(18);
  const hRaw = buf.readInt32LE(22);
  const h = Math.abs(hRaw);
  const bpp = buf.readUInt16LE(28) / 8;
  const stride = Math.ceil((w * bpp) / 4) * 4;
  const skipTop = Math.round(h * 0.07); // status bar (clock changes)
  const sig = [];
  for (let y = skipTop; y < h; y += 8) {
    const row = hRaw < 0 ? y : h - 1 - y;
    for (let x = 0; x < w; x += 8) {
      const p = off + row * stride + x * bpp;
      sig.push(buf[p], buf[p + 1], buf[p + 2]);
    }
  }
  return Uint8Array.from(sig);
}
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 8) diff++;
  return diff / a.length < 0.002;
};

function footprint(pid) {
  const r = spawnSync("vmmap", ["--summary", String(pid)], { encoding: "utf8", maxBuffer: 64 << 20 });
  const m = r.stdout?.match(/Physical footprint:\s*([\d.]+)([KMG])/);
  if (!m) return null;
  return Math.round(Number(m[1]) * { K: 1, M: 1024, G: 1024 * 1024 }[m[2]]);
}

function launch(app) {
  spawnSync("xcrun", ["simctl", "terminate", udid, app.bundleId]);
  execFileSync("sleep", ["1"]);
  const t0 = performance.now();
  const lo = simctl("launch", udid, app.bundleId);
  const spawnedMs = Math.round(performance.now() - t0);
  const pid = Number(lo.match(/:\s*(\d+)/)?.[1]);
  const shots = [];
  while (performance.now() - t0 < settle * 1000) {
    const s = performance.now() - t0;
    spawnSync("xcrun", ["simctl", "io", udid, "screenshot", "--type=bmp", shot]);
    const e = performance.now() - t0;
    shots.push({ s, e, sig: signature(readFileSync(shot)) });
  }
  const final = shots.at(-1).sig;
  let k = shots.length - 1;
  while (k > 0 && same(shots[k - 1].sig, final)) k--;
  const intervals = shots.slice(1).map((x, i) => x.e - shots[i].e);
  intervals.sort((a, b) => a - b);
  const fp = footprint(pid);
  spawnSync("xcrun", ["simctl", "terminate", udid, app.bundleId]);
  return {
    pid,
    spawnedMs,
    // k === 0: the first screenshot already shows the final screen, so the time is at most its end (censored)
    contentMs: Math.round(shots[k].e),
    contentLowerMs: k === 0 ? 0 : Math.round(shots[k - 1].e),
    censored: k === 0,
    intervalMs: Math.round(intervals[Math.floor(intervals.length / 2)]),
    shots: shots.length,
    footprintKb: fp,
  };
}

const runtime = simctl("list", "devices", "-j");
const dev = Object.entries(JSON.parse(runtime).devices).flatMap(([rt, ds]) => ds.map((d) => ({ ...d, runtime: rt }))).find((d) => d.udid === udid);
const host = {
  mac: execFileSync("sysctl", ["-n", "machdep.cpu.brand_string"], { encoding: "utf8" }).trim(),
  macos: execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }).trim(),
  xcode: execFileSync("xcodebuild", ["-version"], { encoding: "utf8" }).split("\n")[0],
};
const device = { simulator: true, name: dev?.name, runtime: dev?.runtime, udid, host };
console.log("device", device);
for (const app of apps) {
  simctl("install", udid, resolve(dirname(appsFile), app.app));
  simctl("launch", udid, app.bundleId);
  execFileSync("sleep", [String(settle)]);
  simctl("io", udid, "screenshot", join(out, `${app.label}-settled.png`));
  spawnSync("xcrun", ["simctl", "terminate", udid, app.bundleId]);
}
for (const app of apps) launch(app); // warm-up, discarded

const results = [];
for (let i = 0; i < runs; i++) {
  const order = apps.map((_, k) => apps[(k + i) % apps.length]);
  for (const app of order) {
    const r = launch(app);
    results.push({ run: i + 1, app: app.label, bundleId: app.bundleId, ...r });
    console.log(i + 1, app.label, `content ${r.censored ? "<=" : ""}${r.contentMs} (+-${r.intervalMs}) footprint ${r.footprintKb}`);
  }
}
rmSync(shot, { force: true });
writeFileSync(join(out, "runs.json"), `${JSON.stringify({ date: new Date().toISOString(), device, settleSeconds: settle, apps, results }, null, 2)}\n`);
const cols = ["run", "app", "spawnedMs", "contentLowerMs", "contentMs", "censored", "intervalMs", "shots", "footprintKb"];
writeFileSync(join(out, "runs.csv"), `${[cols.join(","), ...results.map((r) => cols.map((c) => r[c]).join(","))].join("\n")}\n`);
console.log(`wrote ${join(out, "runs.json")}`);
