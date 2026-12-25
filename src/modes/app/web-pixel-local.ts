import type { PNG } from 'pngjs';
import { DEFAULT_THRESHOLDS } from '../../core/scoring.js';
import { hexToRgb } from '../../core/util/png.js';

/**
 * Local ink match of a web pair (internal: `comparePixelPngs` in web-pixel.ts is the only caller).
 *
 * The default ink-match limit (98.5 %) is a share of the ink of the whole screenshot, so a change that touches one label of a
 * busy page, 27 pixels among 20 000, stays far above it. The same allowance is applied here where the change is: the counted
 * diff pixels are grouped into regions (pixels within `gapCss` of each other), and each region is judged against the ink in its own
 * bounding box widened by `padCss`: 1.5 % of the local ink may differ, as 1.5 % of the whole screen may. Nothing is new except
 * where the existing limit is measured; a clean pair has no region.
 *
 * A region of fewer than `LOCAL_MIN_REGION_PX` counted pixels is a speck, not a changed element, and is left to the strict
 * budget: the default thresholds have always tolerated a few stray pixels (the help of `rwa web compare --pixel`) and still do.
 *
 * `gapCss` and `padCss` are 8 CSS px, half a line of 16 px text: a region is about a word and its neighbourhood, so the
 * glyph-edge pixels of a text node split differently (1 to 6 px, 0.9 to 1.2 % of the local ink in the recorded pairs) stay
 * inside the limit and a changed word, a lost space or a missing underline (13 to 98 %) do not. docs/trust/web-default-defects.md
 * lists both and what other values would do.
 */
export const LOCAL_REGION_GAP_CSS_PX = 8;
export const LOCAL_REGION_PAD_CSS_PX = 8;
/** Fewer counted pixels than this in one region are a speck, not a changed element (one thin glyph stem is about 8 px). */
export const LOCAL_MIN_REGION_PX = 8;

export interface LocalRegion {
  /** Counted diff pixels in the region. */
  diffPx: number;
  /** Pixels that are ink (not a flat surface colour) in either capture, inside the widened box. */
  inkPx: number;
  /** `100 - 100 * diffPx / inkPx`, two decimals, the same scale as the whole-screen ink match. */
  inkMatch: number;
  /** The widened bounding box, in device pixels. */
  box: { x: number; y: number; w: number; h: number };
}

/** The region with the lowest local ink match (the first of those equal) among regions of at least `LOCAL_MIN_REGION_PX` pixels, or null. */
export function worstLocalRegion(
  a: PNG,
  b: PNG,
  diff: PNG,
  flatHex: string[],
  scale: number,
  flatTolerance = 6,
): LocalRegion | null {
  const { width: w, height: h } = a;
  const gap = Math.max(1, Math.round(LOCAL_REGION_GAP_CSS_PX * scale));
  const pad = Math.round(LOCAL_REGION_PAD_CSS_PX * scale);
  // counted diff pixels in scan order (row by row, left to right)
  let n = 0;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) n++;
  }
  if (n === 0) return null;
  const counted = new Int32Array(n);
  for (let p = 0, k = 0; p < w * h; p++) {
    const i = p * 4;
    if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) counted[k++] = p;
  }

  // Regions: counted pixels joined when within `gap` px of each other (Chebyshev). Union-find over indexes into `counted`.
  // In scan order, a pixel is joined to the newest earlier counted pixel of each column within `gap` of its own and
  // `gap` rows above at most. That gives the same regions as joining it to every earlier counted pixel within `gap`: an
  // older one in such a column is within `gap` of the newest one of that column and was already joined to it.
  const parent = new Int32Array(n);
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (c !== r) {
      const next = parent[c];
      parent[c] = r;
      c = next;
    }
    return r;
  };
  const lastInColumn = new Int32Array(w).fill(-1);
  for (let k = 0; k < n; k++) {
    parent[k] = k;
    const p = counted[k];
    const x = p % w;
    const y = (p - x) / w;
    const c0 = Math.max(0, x - gap);
    const c1 = Math.min(w - 1, x + gap);
    for (let c = c0; c <= c1; c++) {
      const q = lastInColumn[c];
      if (q < 0 || (counted[q] - c) / w < y - gap) continue;
      const ra = find(k);
      const rb = find(q);
      if (ra !== rb) parent[ra] = rb;
    }
    lastInColumn[x] = k;
  }
  // bounding boxes, in the order each region's first pixel comes in scan order
  const regionOf = new Int32Array(n).fill(-1);
  const boxes: { x0: number; y0: number; x1: number; y1: number; n: number }[] = [];
  for (let k = 0; k < n; k++) {
    const r = find(k);
    const p = counted[k];
    const x = p % w;
    const y = (p - x) / w;
    if (regionOf[r] < 0) {
      regionOf[r] = boxes.length;
      boxes.push({ x0: x, y0: y, x1: x, y1: y, n: 1 });
    } else {
      const g = boxes[regionOf[r]];
      if (x < g.x0) g.x0 = x;
      if (y < g.y0) g.y0 = y;
      if (x > g.x1) g.x1 = x;
      if (y > g.y1) g.y1 = y;
      g.n++;
    }
  }
  const judged = boxes.filter((g) => g.n >= LOCAL_MIN_REGION_PX);
  if (judged.length === 0) return null;

  // ink of every pixel once (a flat colour in neither capture), summed over rectangles with a summed-area table
  const flats = flatHex.map(hexToRgb);
  const isInk = (d: Buffer, i: number) => {
    for (let k = 0; k < flats.length; k++) {
      const f = flats[k];
      if (
        Math.abs(d[i] - f[0]) <= flatTolerance &&
        Math.abs(d[i + 1] - f[1]) <= flatTolerance &&
        Math.abs(d[i + 2] - f[2]) <= flatTolerance
      )
        return false;
    }
    return true;
  };
  let ry0 = h;
  let ry1 = -1;
  for (const g of judged) {
    ry0 = Math.min(ry0, Math.max(0, g.y0 - pad));
    ry1 = Math.max(ry1, Math.min(h - 1, g.y1 + pad));
  }
  // rows ry0..ry1 only: table row t holds the sums of image rows ry0..ry0+t-1
  const W = w + 1;
  const table = new Int32Array(W * (ry1 - ry0 + 2));
  for (let y = ry0; y <= ry1; y++) {
    const t = (y - ry0 + 1) * W;
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (isInk(a.data, i) || isInk(b.data, i)) row++;
      table[t + x + 1] = table[t - W + x + 1] + row;
    }
  }
  const inkIn = (x0: number, y0: number, x1: number, y1: number) => {
    const top = (y0 - ry0) * W;
    const bottom = (y1 - ry0 + 1) * W;
    return table[bottom + x1 + 1] - table[bottom + x0] - table[top + x1 + 1] + table[top + x0];
  };

  let worst: LocalRegion | null = null;
  for (const g of judged.sort((p, q) => p.y0 - q.y0 || p.x0 - q.x0)) {
    const x0 = Math.max(0, g.x0 - pad);
    const x1 = Math.min(w - 1, g.x1 + pad);
    const y0 = Math.max(0, g.y0 - pad);
    const y1 = Math.min(h - 1, g.y1 + pad);
    const ink = inkIn(x0, y0, x1, y1);
    const inkMatch = Math.round((100 - (g.n / Math.max(1, ink)) * 100) * 100) / 100;
    if (!worst || inkMatch < worst.inkMatch)
      worst = { diffPx: g.n, inkPx: ink, inkMatch, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  }
  return worst;
}

/** The limit a region is judged against: the judge's own whole-screen ink match. */
export const LOCAL_INK_MATCH_LIMIT = DEFAULT_THRESHOLDS.inkMatch;
