import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  blit,
  createImage,
  dominantShare,
  fillRect,
  hexToRgb,
  isBlankFrame,
  lumaStdDev,
  readPng,
  resize,
  rgbToHex,
  strokeRect,
  writePng,
} from '../src/core/util/png.js';

type Img = ReturnType<typeof createImage>;
const px = (img: Img, x: number, y: number) => {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
};

describe('colours', () => {
  it('hexToRgb reads #RRGGBB with or without #, any case, and trims', () => {
    assert.deepEqual(hexToRgb('#ff8000'), [255, 128, 0]);
    assert.deepEqual(hexToRgb('FF8000'), [255, 128, 0]);
    assert.deepEqual(hexToRgb('  #0a0B0c '), [10, 11, 12]);
  });
  it('hexToRgb rejects short hex, wrong length and non-hex text', () => {
    for (const bad of ['#f80', '#ff80000', '#gg0000', '', 'red']) {
      assert.throws(() => hexToRgb(bad), /not a #RRGGBB colour/, bad);
    }
  });
  it('rgbToHex writes upper case and pads, and round-trips with hexToRgb', () => {
    assert.equal(rgbToHex(0, 0, 0), '#000000');
    assert.equal(rgbToHex(255, 128, 1), '#FF8001');
    for (const hex of ['#000000', '#FFFFFF', '#0A0B0C', '#123456']) {
      assert.equal(rgbToHex(...hexToRgb(hex)), hex);
    }
  });
});

describe('createImage and files', () => {
  it('fills every pixel with the colour, opaque', () => {
    const img = createImage(3, 2, [10, 20, 30]);
    assert.equal(img.width, 3);
    assert.equal(img.height, 2);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 3; x++) assert.deepEqual(px(img, x, y), [10, 20, 30, 255]);
  });
  it('writePng then readPng gives back the same pixels', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-png-'));
    try {
      const img = createImage(4, 4, [1, 2, 3]);
      fillRect(img, 1, 1, 2, 2, [200, 100, 50]);
      const file = path.join(dir, 'a.png');
      writePng(file, img);
      const back = readPng(file);
      assert.equal(back.width, 4);
      assert.equal(back.height, 4);
      assert.deepEqual([...back.data], [...img.data]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('resize', () => {
  it('gives the asked width and keeps the aspect ratio', () => {
    const out = resize(createImage(100, 50), 20);
    assert.equal(out.width, 20);
    assert.equal(out.height, 10);
    assert.equal(resize(createImage(90, 160), 30).height, 53);
  });
  it('never makes a zero-height image', () => {
    assert.equal(resize(createImage(1000, 2), 10).height, 1);
  });
  it('a flat colour stays exactly that colour', () => {
    const out = resize(createImage(37, 61, [12, 200, 99]), 11);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) assert.deepEqual(px(out, x, y), [12, 200, 99, 255]);
    }
  });
  it('averages the pixels of each box (black and white halves meet in the middle grey)', () => {
    const src = createImage(2, 2, [0, 0, 0]);
    fillRect(src, 1, 0, 1, 2, [255, 255, 255]);
    const [r, g, b] = px(resize(src, 1), 0, 0);
    for (const v of [r, g, b]) assert.ok(v >= 127 && v <= 128, `got ${v}`);
  });
  it('keeps left and right where they were when shrinking by two', () => {
    const src = createImage(4, 2, [0, 0, 0]);
    fillRect(src, 2, 0, 2, 2, [255, 255, 255]);
    const out = resize(src, 2);
    assert.deepEqual(px(out, 0, 0), [0, 0, 0, 255]);
    assert.deepEqual(px(out, 1, 0), [255, 255, 255, 255]);
  });
});

describe('blit', () => {
  it('copies an opaque source at the offset and leaves the rest alone', () => {
    const dst = createImage(6, 6, [255, 255, 255]);
    blit(dst, createImage(2, 2, [10, 20, 30]), 3, 1);
    assert.deepEqual(px(dst, 3, 1), [10, 20, 30, 255]);
    assert.deepEqual(px(dst, 4, 2), [10, 20, 30, 255]);
    assert.deepEqual(px(dst, 2, 1), [255, 255, 255, 255]);
    assert.deepEqual(px(dst, 5, 1), [255, 255, 255, 255]);
    assert.deepEqual(px(dst, 3, 3), [255, 255, 255, 255]);
  });
  it('a fully transparent source changes nothing', () => {
    const dst = createImage(3, 3, [50, 60, 70]);
    const src = createImage(3, 3, [0, 0, 0]);
    for (let i = 3; i < src.data.length; i += 4) src.data[i] = 0;
    blit(dst, src, 0, 0);
    assert.deepEqual(px(dst, 1, 1), [50, 60, 70, 255]);
  });
  it('blends a half transparent source with what is below', () => {
    const dst = createImage(1, 1, [0, 0, 0]);
    const src = createImage(1, 1, [200, 100, 50]);
    src.data[3] = 128;
    blit(dst, src, 0, 0);
    const [r, g, b, a] = px(dst, 0, 0);
    assert.ok(Math.abs(r - 100) <= 1 && Math.abs(g - 50) <= 1 && Math.abs(b - 25) <= 1, `${r},${g},${b}`);
    assert.equal(a, 255);
  });
  it('clips at every edge without throwing or wrapping around', () => {
    const dst = createImage(4, 4, [255, 255, 255]);
    const src = createImage(3, 3, [0, 0, 0]);
    blit(dst, src, -2, -2);
    assert.deepEqual(px(dst, 0, 0), [0, 0, 0, 255]);
    assert.deepEqual(px(dst, 1, 0), [255, 255, 255, 255]);
    blit(dst, src, 3, 3);
    assert.deepEqual(px(dst, 3, 3), [0, 0, 0, 255]);
    assert.deepEqual(px(dst, 0, 3), [255, 255, 255, 255], 'no wrap to the left edge');
    assert.deepEqual(px(dst, 3, 0), [255, 255, 255, 255], 'no wrap to the top edge');
    blit(dst, src, 100, 100);
    blit(dst, src, -100, -100);
  });
});

describe('fillRect and strokeRect', () => {
  it('fillRect covers exactly x..x+w-1 and y..y+h-1', () => {
    const img = createImage(8, 8, [255, 255, 255]);
    fillRect(img, 2, 3, 3, 2, [1, 2, 3]);
    assert.deepEqual(px(img, 2, 3), [1, 2, 3, 255]);
    assert.deepEqual(px(img, 4, 4), [1, 2, 3, 255]);
    assert.deepEqual(px(img, 5, 3), [255, 255, 255, 255]);
    assert.deepEqual(px(img, 2, 5), [255, 255, 255, 255]);
    assert.deepEqual(px(img, 1, 3), [255, 255, 255, 255]);
  });
  it('fillRect with alpha mixes with the background', () => {
    const img = createImage(2, 2, [0, 0, 0]);
    fillRect(img, 0, 0, 2, 2, [200, 100, 0], 0.5);
    assert.deepEqual(px(img, 1, 1), [100, 50, 0, 255]);
  });
  it('fillRect clips to the image on all sides', () => {
    const img = createImage(4, 4, [255, 255, 255]);
    fillRect(img, -3, -3, 5, 5, [0, 0, 0]);
    fillRect(img, 3, 3, 10, 10, [0, 0, 0]);
    assert.deepEqual(px(img, 1, 1), [0, 0, 0, 255]);
    assert.deepEqual(px(img, 2, 2), [255, 255, 255, 255]);
    assert.deepEqual(px(img, 3, 3), [0, 0, 0, 255]);
    fillRect(img, 50, 50, 5, 5, [0, 0, 0]);
  });
  it('strokeRect draws only the outline, inside the box, with the thickness asked', () => {
    const img = createImage(12, 12, [255, 255, 255]);
    const ink = [9, 9, 9, 255];
    strokeRect(img, 2, 2, 6, 6, 2, [9, 9, 9]);
    for (const [x, y] of [
      [2, 2],
      [3, 2],
      [7, 7],
      [6, 7],
      [2, 7],
      [7, 2],
      [4, 2],
      [2, 4],
      [7, 4],
      [4, 7],
    ]) {
      assert.deepEqual(px(img, x, y), ink, `${x},${y}`);
    }
    for (const [x, y] of [
      [4, 4],
      [5, 5],
      [1, 1],
      [8, 8],
      [8, 4],
      [4, 1],
      [4, 8],
    ]) {
      assert.deepEqual(px(img, x, y), [255, 255, 255, 255], `${x},${y}`);
    }
  });
  it('strokeRect partly outside the image clips: only the bottom and right edges land, the corner is inked', () => {
    const img = createImage(5, 5);
    strokeRect(img, -2, -2, 5, 5, 1, [0, 0, 0]);
    for (const [x, y] of [
      [0, 2],
      [1, 2],
      [2, 2],
      [2, 0],
      [2, 1],
    ])
      assert.deepEqual(px(img, x, y), [0, 0, 0, 255], `${x},${y}`);
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [0, 1],
      [3, 3],
      [4, 4],
      [3, 2],
    ])
      assert.deepEqual(px(img, x, y), [255, 255, 255, 255], `${x},${y}`);
  });
});

describe('uniformity measures', () => {
  const halves = (w: number, h: number) => {
    const img = createImage(w, h, [255, 255, 255]);
    fillRect(img, 0, 0, w, h / 2, [0, 0, 0]);
    return img;
  };
  it('dominantShare is 1 for a flat image', () => {
    assert.equal(dominantShare(createImage(60, 100, [3, 4, 5])), 1);
  });
  it('dominantShare is one half for a half and half image', () => {
    assert.equal(dominantShare(halves(60, 100)), 0.5);
  });
  it('dominantShare ignores the status bar and home indicator bands', () => {
    const img = createImage(60, 100, [255, 255, 255]);
    fillRect(img, 0, 0, 60, 8, [0, 0, 0]);
    fillRect(img, 0, 92, 60, 8, [0, 0, 0]);
    assert.equal(dominantShare(img), 1);
  });
  it('dominantShare of an image too small to sample is 1', () => {
    assert.equal(dominantShare(createImage(1, 1)), 1);
  });
  it('lumaStdDev is 0 for a flat image, however bright', () => {
    assert.ok(lumaStdDev(createImage(40, 80, [0, 0, 0])) < 1e-6);
    assert.ok(lumaStdDev(createImage(40, 80, [255, 255, 255])) < 1e-6);
  });
  it('lumaStdDev is about 0.5 for black and white halves and grows with contrast', () => {
    const img = createImage(20, 80, [255, 255, 255]);
    fillRect(img, 0, 0, 10, 80, [0, 0, 0]);
    assert.ok(Math.abs(lumaStdDev(img) - 0.5) < 0.01);
    const grey = createImage(20, 80, [160, 160, 160]);
    fillRect(grey, 0, 0, 10, 80, [100, 100, 100]);
    assert.ok(lumaStdDev(grey) > 0);
    assert.ok(lumaStdDev(grey) < lumaStdDev(img));
  });
  it('lumaStdDev of an image too small to sample is 0', () => {
    assert.equal(lumaStdDev(createImage(1, 1)), 0);
  });
  it('isBlankFrame is true for one colour and false once a sampled pixel differs', () => {
    assert.equal(isBlankFrame(createImage(60, 100, [0, 0, 0])), true);
    const img = createImage(60, 100, [0, 0, 0]);
    fillRect(img, 30, 50, 1, 1, [255, 255, 255]);
    assert.equal(isBlankFrame(img), false);
  });
});
