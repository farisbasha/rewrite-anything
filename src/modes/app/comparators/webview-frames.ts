/**
 * Element frames of a WebView original, and the port's frames measured the same way.
 *
 * Chromium does not report a web node's own box to Android accessibility. It rounds it twice:
 *
 * 1. content/browser/accessibility/web_contents_accessibility_base.cc, WebContentsAccessibilityBase::GetAbsoluteBoundsForNode:
 *    `gfx::ScaleToEnclosingRect(node->GetUnclippedRootFrameBoundsRect(), 1 / device_scale_factor)`. The node's rect in whole
 *    physical pixels of the root frame becomes the enclosing rect in whole CSS pixels (float maths, floor of the
 *    left/top edge, ceiling of the right/bottom edge; ui/gfx/geometry/rect.h).
 * 2. content/public/android/java/src/org/chromium/content/browser/accessibility/AccessibilityNodeInfoBuilder.java,
 *    convertWebRectToAndroidCoordinates: each edge `(int) fromLocalCssToPix(edge)` (CSS px times the device scale
 *    factor in float, truncated), then offset by the WebView's place on the screen.
 *
 * A 48 px button at CSS x 4..52 on a 2.625 device (physical 10.5..136.5, whole pixels 10..137) reads 7..139 px: 2.3 dp
 * wider than its box. A native port reports its view's own bounds, so the same box would differ by more than the frame
 * tolerance although nothing on the screen differs. When the original's elements were read inside a WebView host, the
 * port's frames go through the same two steps (relative to that host) before the comparison, so both sides are measured
 * by one function. The comparison itself (compareFrames) is unchanged. Elements of a port that is itself a WebView, and
 * every element when the original is not a WebView, are left as they are.
 */

import type { Element, WebViewHost } from '../../../core/types.js';

/** Android `View#getAccessibilityClassName` of a WebView, and of Chromium's root web node in the same tree. */
export const WEBVIEW_CLASS = 'android.webkit.WebView';

const f32 = Math.fround;

/**
 * One rectangle in screen pixels, as Chromium reports a web node with that rect in physical pixels: the enclosing rect in
 * CSS px relative to the host, each edge back to pixels and truncated, plus the host's offset. `dsf` is the device
 * scale factor (px per CSS px = px per dp on Android).
 */
export function chromiumBoundsPx(
  r: { l: number; t: number; r: number; b: number },
  host: { x: number; y: number },
  dsf: number,
): { l: number; t: number; r: number; b: number } {
  const inv = f32(1 / dsf);
  const scale = f32(dsf);
  const css = (v: number, up: boolean) => (up ? Math.ceil : Math.floor)(f32(v * inv));
  const px = (c: number) => Math.trunc(f32(c * scale));
  const [l, t, r2, b] = [r.l - host.x, r.t - host.y, r.r - host.x, r.b - host.y];
  // ScaleToEnclosingRect keeps an empty side empty
  const cl = css(l, false);
  const ct = css(t, false);
  const cr = r2 === l ? cl : css(r2, true);
  const cb = b === t ? ct : css(b, true);
  return { l: px(cl) + host.x, t: px(ct) + host.y, r: px(cr) + host.x, b: px(cb) + host.y };
}

const dp = (px: number, scale: number) => Math.round((px / scale) * 10) / 10;

/**
 * The WebView host the original's elements were read in, when they all share one; null for a native original (then
 * nothing changes) or when the capture does not say.
 */
export function webViewHostOf(original: Element[]): WebViewHost | null {
  const host = original.find((e) => e.web)?.web;
  return host ?? null;
}

/**
 * The port's elements measured like the original's: unchanged unless the original was read inside a WebView host. Then
 * every port element that is not itself a web node and lies inside the host goes through chromiumBoundsPx. Element
 * frames are kept in dp with one decimal (extractAndroidElements), so the pixel edge is recovered by rounding dp x dsf
 * (exact while dsf < 10).
 */
export function measureLikeOriginal(original: Element[], port: Element[]): Element[] {
  const host = webViewHostOf(original);
  if (!host) return port;
  const { dsf } = host;
  return port.map((e) => {
    if (e.web) return e;
    const r = {
      l: Math.round(e.x * dsf),
      t: Math.round(e.y * dsf),
      r: Math.round((e.x + e.w) * dsf),
      b: Math.round((e.y + e.h) * dsf),
    };
    const inside = r.l >= host.x && r.t >= host.y && r.r <= host.x + host.w && r.b <= host.y + host.h;
    if (!inside) return e;
    const q = chromiumBoundsPx(r, host, dsf);
    return { ...e, x: dp(q.l, dsf), y: dp(q.t, dsf), w: dp(q.r - q.l, dsf), h: dp(q.b - q.t, dsf) };
  });
}
