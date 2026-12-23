import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { PNG } from 'pngjs';
import { hexToRgb, writePng } from '../src/core/util/png.js';
import { dominantColors, findClusters, solidDiff } from '../src/modes/app/comparators/pixel.js';
import {
  measurePixelNoise,
  measurePixelNoiseAll,
  measurePixelNoiseLocal,
} from '../src/modes/app/web-budget.js';
import {
  LOCAL_MIN_REGION_PX,
  LOCAL_REGION_GAP_CSS_PX,
  LOCAL_REGION_PAD_CSS_PX,
  worstLocalRegion,
} from '../src/modes/app/web-pixel-local.js';

// The faster region, cluster and colour counting must give exactly what the straightforward versions give. These are the
// straightforward versions (pairwise joins, Map counts), checked against the real ones on random images.

let seed = 7;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const PALETTE = [
  [255, 255, 255],
  [30, 30, 30],
  [0, 120, 255],
  [250, 250, 250],
];

function image(w: number, h: number, noise: number): PNG {
  const p = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h; i++) {
    const c = rnd() < noise ? PALETTE[Math.floor(rnd() * PALETTE.length)] : PALETTE[0];
    if (i % w > 0 && rnd() < 0.5) p.data.copy(p.data, i * 4, i * 4 - 4, i * 4);
    else [p.data[i * 4], p.data[i * 4 + 1], p.data[i * 4 + 2]] = c;
    p.data[i * 4 + 3] = 255;
  }
  return p;
}

function redMask(w: number, h: number, density: number): PNG {
  const d = new PNG({ width: w, height: h });
  for (let p = 0; p < w * h; p++) if (rnd() < density) d.data[p * 4] = 255;
  return d;
}

const isRed = (d: PNG, p: number) =>
  d.data[p * 4] === 255 && d.data[p * 4 + 1] === 0 && d.data[p * 4 + 2] === 0;

function joinAll(points: number[], w: number, gap: number): number[] {
  const parent = points.map((_, k) => k);
  const find = (k: number): number => {
    let r = k;
    while (parent[r] !== r) r = parent[r];
    return r;
  };
  for (let i = 0; i < points.length; i++)
    for (let j = 0; j < i; j++) {
      const dx = Math.abs((points[i] % w) - (points[j] % w));
      const dy = Math.abs(Math.floor(points[i] / w) - Math.floor(points[j] / w));
      if (dx <= gap && dy <= gap) parent[find(i)] = find(j);
    }
  return points.map((_, k) => find(k));
}

function boxesOf(points: number[], roots: number[], w: number) {
  const boxes = new Map<number, { x0: number; y0: number; x1: number; y1: number; n: number }>();
  points.forEach((p, k) => {
    const x = p % w;
    const y = Math.floor(p / w);
    const g = boxes.get(roots[k]);
    if (!g) boxes.set(roots[k], { x0: x, y0: y, x1: x, y1: y, n: 1 });
    else
      Object.assign(g, {
        x0: Math.min(g.x0, x),
        y0: Math.min(g.y0, y),
        x1: Math.max(g.x1, x),
        y1: Math.max(g.y1, y),
        n: g.n + 1,
      });
  });
  return [...boxes.values()];
}

function plainWorstLocalRegion(a: PNG, b: PNG, diff: PNG, flatHex: string[], scale: number) {
  const { width: w, height: h } = a;
  const gap = Math.max(1, Math.round(LOCAL_REGION_GAP_CSS_PX * scale));
  const pad = Math.round(LOCAL_REGION_PAD_CSS_PX * scale);
  const counted: number[] = [];
  for (let p = 0; p < w * h; p++) if (isRed(diff, p)) counted.push(p);
  if (counted.length === 0) return null;
  const flats = flatHex.map(hexToRgb);
  const isInk = (d: Buffer, i: number) =>
    !flats.some(
      ([r, g, bb]) => Math.abs(d[i] - r) <= 6 && Math.abs(d[i + 1] - g) <= 6 && Math.abs(d[i + 2] - bb) <= 6,
    );
  let worst: ReturnType<typeof worstLocalRegion> = null;
  for (const g of boxesOf(counted, joinAll(counted, w, gap), w).sort((p, q) => p.y0 - q.y0 || p.x0 - q.x0)) {
    if (g.n < LOCAL_MIN_REGION_PX) continue;
    const x0 = Math.max(0, g.x0 - pad);
    const x1 = Math.min(w - 1, g.x1 + pad);
    const y0 = Math.max(0, g.y0 - pad);
    const y1 = Math.min(h - 1, g.y1 + pad);
    let ink = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        if (isInk(a.data, (y * w + x) * 4) || isInk(b.data, (y * w + x) * 4)) ink++;
    const inkMatch = Math.round((100 - (g.n / Math.max(1, ink)) * 100) * 100) / 100;
    if (!worst || inkMatch < worst.inkMatch)
      worst = { diffPx: g.n, inkPx: ink, inkMatch, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  }
  return worst;
}

describe('web pixel judge: faster counting gives the same numbers', () => {
  it('worstLocalRegion matches pairwise region joining (desktop and phone scales)', () => {
    for (let t = 0; t < 40; t++) {
      const w = 10 + Math.floor(rnd() * 50);
      const h = 10 + Math.floor(rnd() * 50);
      const a = image(w, h, 0.3);
      const b = image(w, h, 0.3);
      const diff = redMask(w, h, rnd() * 0.3);
      for (const scale of [0.25, 0.5, 1, 2.625]) {
        const flats = ['#FFFFFF', '#1E1E1E'].slice(0, 1 + (t % 2));
        assert.deepEqual(
          worstLocalRegion(a, b, diff, flats, scale),
          plainWorstLocalRegion(a, b, diff, flats, scale),
        );
      }
    }
  });

  it('findClusters matches pairwise joining of solid diff pixels, largest first, ties in scan order', () => {
    for (let t = 0; t < 40; t++) {
      const w = 8 + Math.floor(rnd() * 40);
      const h = 8 + Math.floor(rnd() * 40);
      const diff = redMask(w, h, 0.5 + rnd() * 0.5);
      const ignore = new Uint8Array(w * h).map(() => (rnd() < 0.05 ? 1 : 0));
      const solid = solidDiff(diff, ignore);
      const points: number[] = [];
      for (let p = 0; p < w * h; p++) if (solid[p]) points.push(p);
      for (const gap of [1, 2, 3]) {
        const want = boxesOf(points, joinAll(points, w, gap), w)
          .map((g) => ({ x: g.x0, y: g.y0, w: g.x1 - g.x0 + 1, h: g.y1 - g.y0 + 1, pixels: g.n }))
          .sort((p, q) => q.pixels - p.pixels);
        assert.deepEqual(findClusters(diff, ignore, gap), want);
      }
    }
  });

  it('dominantColors matches a count per pixel (order of equal shares: first seen first)', () => {
    for (let t = 0; t < 20; t++) {
      const w = 5 + Math.floor(rnd() * 40);
      const h = 5 + Math.floor(rnd() * 40);
      const img = image(w, h, 0.6);
      const ignore = new Uint8Array(w * h).map(() => (rnd() < 0.1 ? 1 : 0));
      const counts = new Map<string, number>();
      let total = 0;
      for (let p = 0; p < w * h; p++) {
        if (ignore[p]) continue;
        const hex =
          `#${[0, 1, 2].map((k) => img.data[p * 4 + k].toString(16).padStart(2, '0')).join('')}`.toUpperCase();
        counts.set(hex, (counts.get(hex) ?? 0) + 1);
        total++;
      }
      for (const share of [0.01, 0.1, 0.3]) {
        const want = [...counts]
          .filter(([, n]) => n / Math.max(1, total) >= share)
          .sort((p, q) => q[1] - p[1])
          .slice(0, 8)
          .map(([k]) => k);
        assert.deepEqual(dominantColors(img, ignore, share), want);
      }
    }
  });

  it('measurePixelNoiseAll gives what the two separate measurements give', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-noise-all-'));
    const a = path.join(dir, 'a');
    const b = path.join(dir, 'b');
    fs.mkdirSync(a);
    fs.mkdirSync(b);
    for (const name of ['one', 'two', 'three']) {
      const x = image(60, 40, 0.2);
      const y = new PNG({ width: 60, height: 40 });
      x.data.copy(y.data);
      for (let k = 0; k < 30; k++) y.data[Math.floor(rnd() * 60 * 40) * 4] = 0;
      writePng(path.join(a, `${name}.png`), x);
      writePng(path.join(b, `${name}.png`), y);
    }
    const all = measurePixelNoiseAll(a, b, 'desktop-1280');
    assert.deepEqual(all.diffPx, measurePixelNoise(a, b, 'desktop-1280'));
    assert.deepEqual(all.localInkMatch, measurePixelNoiseLocal(a, b, 'desktop-1280'));
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
