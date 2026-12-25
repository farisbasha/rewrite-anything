#!/usr/bin/env node
// Cold start, time to settled content and memory for two or more Android apps on one device, in alternating order.
//
//   node measure-android.mjs --apps apps.json --out results/<run>/android [--runs 20] [--settle 10] [--modes verify,speed-profile]
//
// --apks-on-device <dir>: install with `pm install -r <dir>/<apk file name>` from APKs already on the device.
// apps.json: [{ "label": "expo", "package": "com.example", "activity": ".MainActivity", "apk": "original.apk" }, ...]
// Uses `adb` from PATH and ANDROID_SERIAL. Installs each APK with `adb install -r`, touches no other package, and
// prints the packages it installed so they can be removed afterwards (`--uninstall` removes them at the end).
//
// One launch:
//   1. `am start -S -W -n <pkg>/<activity>`: TotalTime (to the first frame of the activity window, from am).
//   2. Wait --settle seconds, then `dumpsys gfxinfo <pkg> framestats` and `dumpsys meminfo <pkg>`.
//   3. Time to settled content = FrameCompleted of the last frame the app drew in the settle window, minus the
//      monotonic time of ActivityTaskManager's "START u0" line for this launch (`logcat -v monotonic`). Both are
//      CLOCK_MONOTONIC, so the difference is exact to the millisecond of the log line. The system splash/starting
//      window is drawn by system_server and does not count; only frames the app itself renders do. A run where the
//      app still draws in the last 2 s of the window is flagged `stillDrawing` (the metric is then not a settle time).
//   4. Memory: TOTAL PSS and TOTAL RSS of the app process at the end of the settle window.
// Order: run i launches the apps rotated by i (A B, B A, ...), so drift on the device hits every app the same.
// ART compile state is pinned per mode for every package with `cmd package compile -m <mode> -f` before its series;
// the first launch after each compile is a discarded warm-up. Whether a baseline profile was applied shows in
// `compileState` (dumpsys package dexopt); a speed-profile series without a profile is the same as verify.
//
// Cross-check (--screencap-check N, default 3): N extra launches per app where the host polls raw `screencap` from
// `am start -S` (no -W) and records when the screen first equals the settled screen for good (status bar rows
// dropped). Its resolution is one screencap (~100-400 ms on a phone), so it only confirms the frame-stats number
// is in the right place; it is reported next to it, not instead of it.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
if (!args.apps || !args.out) {
  console.error("usage: measure-android.mjs --apps apps.json --out <dir> [--runs 20] [--settle 10] [--modes verify,speed-profile] [--uninstall]");
  process.exit(2);
}
const appsFile = resolve(args.apps);
const apps = JSON.parse(readFileSync(appsFile, "utf8"));
const runs = Number(args.runs ?? 20);
const settle = Number(args.settle ?? 10);
const modes = String(args.modes ?? "verify,speed-profile").split(",");
const out = resolve(args.out);
mkdirSync(out, { recursive: true });

const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 64 << 20 });
const sh = (cmd) => adb("shell", cmd);
const sleep = (s) => execFileSync("sleep", [String(s)]);

function deviceInfo() {
  const p = (k) => sh(`getprop ${k}`).trim();
  return {
    model: p("ro.product.model"),
    manufacturer: p("ro.product.manufacturer"),
    android: p("ro.build.version.release"),
    sdk: p("ro.build.version.sdk"),
    abi: p("ro.product.cpu.abi"),
    emulator: p("ro.kernel.qemu") === "1" || p("ro.boot.qemu") === "1" || /emulator|sdk_gphone/i.test(p("ro.product.model")),
    serial: process.env.ANDROID_SERIAL ?? adb("get-serialno").trim(),
  };
}

function lastStartLine(pkg) {
  const log = adb("logcat", "-d", "-v", "monotonic", "-t", "4000", "ActivityTaskManager:I", "*:S");
  const lines = log.split("\n").filter((l) => l.includes("START u0") && l.includes(`cmp=${pkg}/`));
  const m = lines.at(-1)?.match(/^\s*(\d+)\.(\d+)/);
  return m ? Number(m[1]) * 1000 + Number(m[2].padEnd(3, "0").slice(0, 3)) : null;
}

function frames(pkg) {
  const txt = sh(`dumpsys gfxinfo ${pkg} framestats`);
  const total = Number(txt.match(/Total frames rendered:\s*(\d+)/)?.[1] ?? Number.NaN);
  const blocks = txt.split("---PROFILEDATA---").filter((_, i) => i % 2 === 1);
  const rows = [];
  for (const b of blocks) {
    const lines = b.trim().split("\n");
    const head = lines[0].split(",");
    const iv = head.indexOf("IntendedVsync");
    const fc = head.indexOf("FrameCompleted");
    for (const l of lines.slice(1)) {
      const c = l.split(",");
      const done = Number(c[fc]);
      if (done > 0) rows.push({ intended: Number(c[iv]) / 1e6, completed: done / 1e6 });
    }
  }
  rows.sort((a, b) => a.completed - b.completed);
  return { total, rows };
}

function memory(pkg) {
  const txt = sh(`dumpsys meminfo ${pkg}`);
  const pss = Number(txt.match(/TOTAL PSS:\s*(\d+)/)?.[1] ?? txt.match(/^\s*TOTAL\s+(\d+)/m)?.[1] ?? Number.NaN);
  const rss = Number(txt.match(/TOTAL RSS:\s*(\d+)/)?.[1] ?? Number.NaN);
  return { pssKb: pss, rssKb: rss };
}

function uptimeMs() {
  // CLOCK_MONOTONIC is not readable from the shell; the newest log line's monotonic stamp is close enough to know
  // the dump time for the stillDrawing flag
  const l = adb("logcat", "-d", "-v", "monotonic", "-t", "1").trim().split("\n").at(-1);
  const m = l?.match(/^\s*(\d+)\.(\d+)/);
  return m ? Number(m[1]) * 1000 + Number(m[2].slice(0, 3)) : null;
}

function launch(app) {
  const comp = `${app.package}/${app.activity}`;
  const am = sh(`am start -S -W -n ${comp}`);
  const totalTime = Number(am.match(/TotalTime:\s*(\d+)/)?.[1] ?? Number.NaN);
  const waitTime = Number(am.match(/WaitTime:\s*(\d+)/)?.[1] ?? Number.NaN);
  const status = am.match(/Status:\s*(\w+)/)?.[1];
  const launchState = am.match(/LaunchState:\s*(\w+)/)?.[1];
  sleep(settle);
  const startMs = lastStartLine(app.package);
  const f = frames(app.package);
  const nowMs = uptimeMs();
  const mem = memory(app.package);
  const last = f.rows.at(-1);
  const first = f.rows[0];
  const contentMs = last && startMs != null ? Math.round(last.completed - startMs) : null;
  const firstFrameMs = first && startMs != null ? Math.round(first.completed - startMs) : null;
  const stillDrawing = last && nowMs != null ? nowMs - last.completed < 2000 : null;
  sh(`am force-stop ${app.package}`);
  return { status, launchState, totalTime, waitTime, firstFrameMs, contentMs, framesRendered: f.total, framesSeen: f.rows.length, stillDrawing, ...mem };
}

function rawShot() {
  const r = spawnSync("adb", ["exec-out", "screencap"], { maxBuffer: 256 << 20 });
  const b = r.stdout;
  const w = b.readUInt32LE(0);
  const h = b.readUInt32LE(4);
  const head = b.length - w * h * 4; // 12 or 16 byte header depending on the Android version
  const sig = [];
  for (let y = Math.round(h * 0.06); y < h; y += 8) for (let x = 0; x < w; x += 8) {
    const p = head + (y * w + x) * 4;
    sig.push(b[p], b[p + 1], b[p + 2]);
  }
  return Uint8Array.from(sig);
}
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 8) diff++;
  return diff / a.length < 0.002;
};
function screencapCheck(app) {
  sh(`am force-stop ${app.package}`);
  sleep(1);
  const t0 = performance.now();
  adb("shell", `am start -S -n ${app.package}/${app.activity}`);
  const shots = [];
  while (performance.now() - t0 < settle * 1000) {
    const s0 = performance.now() - t0;
    const sig = rawShot();
    shots.push({ s: s0, e: performance.now() - t0, sig });
  }
  const final = shots.at(-1).sig;
  let k = shots.length - 1;
  while (k > 0 && same(shots[k - 1].sig, final)) k--;
  sh(`am force-stop ${app.package}`);
  return { app: app.label, settledBetweenMs: [k === 0 ? 0 : Math.round(shots[k - 1].s), Math.round(shots[k].e)], shots: shots.length };
}

const device = deviceInfo();
console.log("device", device);
const installed = [];
for (const app of apps) {
  if (args["apks-on-device"]) {
    // the APKs were copied to the device already (for example streamed over ssh from the build host, so they never
    // land on the machine that runs adb): --apks-on-device /data/local/tmp/perf
    const onDevice = `${args["apks-on-device"]}/${app.apk.split("/").at(-1)}`;
    sh(`pm install -r ${onDevice}`);
    installed.push(app.package);
  } else if (app.apk) {
    adb("install", "-r", resolve(dirname(appsFile), app.apk));
    installed.push(app.package);
  }
  // first launch of a fresh install: lets the app create its storage, then a screenshot of the settled screen
  sh(`am start -S -W -n ${app.package}/${app.activity}`);
  sleep(settle);
  execFileSync("sh", ["-c", `adb exec-out screencap -p > "${join(out, `${app.label}-settled.png`)}"`]);
  sh(`am force-stop ${app.package}`);
}
console.log("installed (remove afterwards):", installed.join(" ") || "none");

const results = [];
const compileState = {};
for (const mode of modes) {
  for (const app of apps) {
    sh(`cmd package compile -m ${mode} -f ${app.package}`);
    compileState[`${mode}:${app.label}`] = sh(`dumpsys package dexopt | grep -A3 "\\[${app.package}\\]"`).trim();
    launch(app); // warm-up, discarded
    sleep(2);
  }
  for (let i = 0; i < runs; i++) {
    const order = apps.map((_, k) => apps[(k + i) % apps.length]);
    for (const app of order) {
      const r = launch(app);
      results.push({ mode, run: i + 1, app: app.label, package: app.package, ...r });
      console.log(mode, i + 1, app.label, `TotalTime ${r.totalTime} content ${r.contentMs} PSS ${r.pssKb}`);
      sleep(2);
    }
  }
}
const crossCheck = [];
for (let i = 0; i < Number(args["screencap-check"] ?? 3); i++)
  for (const app of apps) {
    const c = screencapCheck(app);
    crossCheck.push(c);
    console.log("screencap check", c.app, c.settledBetweenMs.join("-"), "ms");
    sleep(2);
  }
if (args.uninstall) for (const p of installed) adb("uninstall", p);

writeFileSync(join(out, "runs.json"), `${JSON.stringify({ date: new Date().toISOString(), device, settleSeconds: settle, modes, apps, compileState, crossCheck, results }, null, 2)}\n`);
const cols = ["mode", "run", "app", "totalTime", "firstFrameMs", "contentMs", "pssKb", "rssKb", "framesRendered", "stillDrawing", "launchState"];
writeFileSync(join(out, "runs.csv"), `${[cols.join(","), ...results.map((r) => cols.map((c) => r[c]).join(","))].join("\n")}\n`);
console.log(`wrote ${join(out, "runs.json")}`);
