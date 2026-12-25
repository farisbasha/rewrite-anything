#!/usr/bin/env node
// Median and spread per app and metric from the runs.json files of measure-android.mjs / measure-ios.mjs.
//
//   node summarize.mjs <runs.json> [<runs.json> ...] > summary.md
//
// Spread: min, p25, p75, max (nearest-rank). Runs flagged stillDrawing are left out of the content metric only.
// iOS censored runs count with their upper bound (the time is at most that), so an iOS median is an upper bound when
// more than half the runs are censored.
import { readFileSync } from "node:fs";

const q = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))];
function stats(values) {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  return { n: v.length, median: q(v, 0.5), min: v[0], p25: q(v, 0.25), p75: q(v, 0.75), max: v.at(-1) };
}
const fmt = (s, div = 1, digits = 0) =>
  s ? `${(s.median / div).toFixed(digits)} (${(s.min / div).toFixed(digits)}, ${(s.p25 / div).toFixed(digits)}-${(s.p75 / div).toFixed(digits)}, ${(s.max / div).toFixed(digits)}) n=${s.n}` : "-";

for (const file of process.argv.slice(2)) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const d = data.device;
  console.log(`\n### ${file}\n`);
  console.log(d.simulator ? `Simulator: ${d.name}, ${d.runtime}, host ${d.host.mac}, macOS ${d.host.macos}, ${d.host.xcode}` : `Device: ${d.manufacturer} ${d.model}${d.emulator ? " (EMULATOR)" : ""}, Android ${d.android} (API ${d.sdk}), ${d.abi}`);
  console.log(`Date: ${data.date}. Settle window: ${data.settleSeconds} s.\n`);
  const groups = new Map();
  for (const r of data.results) {
    const key = `${r.mode ?? "-"}|${r.app}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const out = [];
  if (d.simulator) {
    console.log("| App | Launch to settled screen, ms | Censored (first shot already final) | Screenshot interval, ms | Footprint, MB |\n| --- | --- | --- | --- | --- |");
    for (const [key, rs] of groups) {
      const s = { content: stats(rs.map((r) => r.contentMs)), censored: rs.filter((r) => r.censored).length, interval: stats(rs.map((r) => r.intervalMs)), fp: stats(rs.map((r) => r.footprintKb)) };
      out.push({ key, ...s });
      console.log(`| ${key.split("|")[1]} | ${fmt(s.content)} | ${s.censored}/${rs.length} | ${s.interval?.median ?? "-"} | ${fmt(s.fp, 1024, 1)} |`);
    }
  } else {
    console.log("| ART mode | App | TotalTime (am), ms | Settled content, ms | PSS, MB | still drawing |\n| --- | --- | --- | --- | --- | --- |");
    for (const [key, rs] of groups) {
      const s = {
        totalTime: stats(rs.map((r) => r.totalTime)),
        content: stats(rs.filter((r) => !r.stillDrawing).map((r) => r.contentMs)),
        pss: stats(rs.map((r) => r.pssKb)),
        stillDrawing: rs.filter((r) => r.stillDrawing).length,
      };
      out.push({ key, ...s });
      const [mode, app] = key.split("|");
      console.log(`| ${mode} | ${app} | ${fmt(s.totalTime)} | ${fmt(s.content)} | ${fmt(s.pss, 1024, 1)} | ${s.stillDrawing}/${rs.length} |`);
    }
  }
  console.log(`\n<!-- ${JSON.stringify(out)} -->`);
}
