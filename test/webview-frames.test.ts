import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareFrames, type Element } from '../src/modes/app/comparators/frames.js';
import { chromiumBoundsPx, measureLikeOriginal } from '../src/modes/app/comparators/webview-frames.js';
import { extractAndroidElements, parseUiDump } from '../src/modes/app/drivers/android/uidump.js';

// Chromium reports a web node's frame to Android rounded twice: enclosing rect in whole CSS px
// (web_contents_accessibility_base.cc, WebContentsAccessibilityBase::GetAbsoluteBoundsForNode), then each edge times the
// device scale factor, truncated (AccessibilityNodeInfoBuilder.java, convertWebRectToAndroidCoordinates).
const DSF = 2.625; // Pixel 6 profile: 420 dpi
const origin = { x: 0, y: 0 };

describe('chromiumBoundsPx', () => {
  it('a 48 px toolbar button at CSS 4..52 (physical 10..137) reads 7..139 px', () => {
    assert.deepEqual(chromiumBoundsPx({ l: 10, t: 10, r: 137, b: 137 }, origin, DSF), {
      l: 7,
      t: 7,
      r: 139,
      b: 139,
    });
  });

  it('offsets by the WebView host, as the captured menu button below the status bar', () => {
    assert.deepEqual(chromiumBoundsPx({ l: 10, t: 138, r: 137, b: 265 }, { x: 0, y: 128 }, DSF), {
      l: 7,
      t: 135,
      r: 139,
      b: 267,
    });
  });

  it('keeps a box whose edges are multiples of 8 CSS px (whole pixels at 2.625)', () => {
    // CSS 8..56 x 16..64 = 21..147 x 42..168 px
    assert.deepEqual(chromiumBoundsPx({ l: 21, t: 42, r: 147, b: 168 }, origin, DSF), {
      l: 21,
      t: 42,
      r: 147,
      b: 168,
    });
  });

  it('widens a box whose edges are not: CSS 12..60 (physical 31..158) reads 28..160', () => {
    assert.deepEqual(chromiumBoundsPx({ l: 31, t: 31, r: 158, b: 158 }, origin, DSF), {
      l: 28,
      t: 28,
      r: 160,
      b: 160,
    });
  });
});

const host = { x: 0, y: 128, w: 1080, h: 2211, dsf: DSF };
// the original's menu button as captured (run 50677401026, login): Chromium's rounding of a 48 px box
const originalMenu: Element = { label: 'menu', x: 2.7, y: 51.4, w: 50.3, h: 50.3, web: host };
const status = (port: Element) =>
  compareFrames([originalMenu], measureLikeOriginal([originalMenu], [port]), 2).rows[0].status;

describe('measureLikeOriginal', () => {
  it('passes a port button with the same 48 px box', () => {
    assert.equal(status({ label: 'menu', x: 4.2, y: 53, w: 48, h: 48 }), 'ok');
    // without the shared measurement the same box is off by 2.3 dp
    assert.equal(
      compareFrames([originalMenu], [{ label: 'menu', x: 4.2, y: 53, w: 48, h: 48 }], 2).rows[0].status,
      'off',
    );
  });

  it('still fails a port button 3 dp to the right', () => {
    assert.equal(status({ label: 'menu', x: 7.2, y: 53, w: 48, h: 48 }), 'off');
  });

  it('still fails a port button 4 dp wider', () => {
    assert.equal(status({ label: 'menu', x: 4.2, y: 53, w: 52, h: 48 }), 'off');
  });

  it('leaves the port alone when the original is not a WebView', () => {
    const native: Element = { label: 'menu', x: 4.2, y: 53, w: 48, h: 48 };
    const port = [{ label: 'menu', x: 4.2, y: 53, w: 48, h: 48 }];
    assert.equal(measureLikeOriginal([native], port), port);
  });

  it('leaves port elements that are web nodes themselves (a WebView port, an A/A pair)', () => {
    const port = [{ ...originalMenu }];
    assert.deepEqual(measureLikeOriginal([originalMenu], port), port);
  });
});

const dump = (inner: string) =>
  `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">` +
  `<node class="android.widget.FrameLayout" package="app" text="" content-desc="" bounds="[0,0][1080,2400]">${inner}</node></hierarchy>`;

describe('extractAndroidElements and WebView hosts', () => {
  const screen = { w: 1080, h: 2400 };
  const filter = { topPt: 0, bottomPt: 2400 / DSF };

  it('marks elements read inside a WebView with the outermost WebView node and the scale', () => {
    const xml = dump(
      `<node class="android.webkit.WebView" package="app" text="" content-desc="" bounds="[0,128][1080,2337]">` +
        `<node class="android.webkit.WebView" package="app" text="" content-desc="" bounds="[0,128][1080,2339]">` +
        `<node class="android.widget.Button" package="app" text="" content-desc="menu" bounds="[7,135][139,267]"/>` +
        `</node></node>`,
    );
    const [e] = extractAndroidElements(parseUiDump(xml), DSF, screen, filter);
    assert.deepEqual(e.web, { x: 0, y: 128, w: 1080, h: 2209, dsf: DSF });
  });

  it('adds nothing to a native capture', () => {
    const xml = dump(
      `<node class="android.widget.Button" package="app" text="" content-desc="menu" bounds="[11,139][137,265]"/>`,
    );
    const els = extractAndroidElements(parseUiDump(xml), DSF, screen, filter);
    assert.deepEqual(els, [{ label: 'menu', x: 4.2, y: 53, w: 48, h: 48 }]);
  });
});
