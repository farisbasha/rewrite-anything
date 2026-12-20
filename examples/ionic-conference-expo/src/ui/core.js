// Shared drawing helpers: text with CSS line heights, ionicons, the material shadows of @ionic/core 9.1.0.
// Written without JSX so every file can be checked with `node --check` (no Babel on the machine that writes the port).
import React from 'react';
import { PixelRatio, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ICONS } from '../icons';

export const h = React.createElement;

// Roboto, the font Ionic md asks for (core.css `html.md { --ion-default-font: "Roboto", "Helvetica Neue", sans-serif }`),
// is Android's system sans-serif: the same file in Chrome and in React Native. Its hhea metrics are ascent 1900, descent
// 500, line gap 0, 2048 units per em. CSS `line-height: normal` in Blink is the font's line spacing with ascent and descent
// each rounded to whole pixels (FontMetrics::AscentDescentWithHacks, SkScalarRoundToScalar). Those are device pixels: Chrome
// on Android lays out with zoom for the device scale factor (use-zoom-for-dsf), so the font is sized at size * dpr before
// its metrics are rounded; 16 CSS px at 2.625 is a 42px font, ascent 39 + descent 10 = 49px, an 18.67dp line (not 19).
// React Native's own default is Android's top/bottom with font padding, taller, so every Text below gets an explicit
// lineHeight from the CSS rule that applies. (First full run 50669937234: the session description ran 0.3dp a line long.)
const ASCENT = 1900 / 2048;
const DESCENT = 500 / 2048;
export const normalLineHeight = (size) => {
  const dpr = PixelRatio.get();
  return (Math.round(size * dpr * ASCENT) + Math.round(size * dpr * DESCENT)) / dpr;
};


// A CSS border width is zoomed to device pixels and floored, never below 1 (Blink StyleBuilderConverter::ClampLineWidth,
// via ConvertBorderWidth, style_builder_converter.cc): 1px at 2.625 draws 2 device pixels, 2px draws 5. React Native
// rounds 1dp to 3 device pixels, so every CSS border goes through this. (Iteration 1 run 50677401026: schedule rows 1
// device pixel taller each, the 1px item border 3px thick in the port, 2px in the original.)
export const cssBorder = (width) => {
  const dpr = PixelRatio.get();
  const px = width * dpr;
  return (px > 0 && px < 1 ? 1 : Math.floor(px)) / dpr;
};

// Where the glyphs sit in a line box. Both engines take the font's ascent A and descent D rounded to whole device pixels
// (Roboto at 14 px: A 34, D 9 in both; iteration 2 run 50687132181, the schedule h3 lines landed on the same pixel row).
// They differ in the leading of a set line-height L (in device pixels):
// - Blink keeps L as a LayoutUnit (1/64 px) and adds floor((L - (A + D)) / 2) above the ascent
//   (`CalculateLeadingSpace`, third_party/blink/renderer/core/layout/inline/line_utils.cc: `((line_height -
//   current_height.LineHeight()) / 2).Floor()` above, the rest below), so lines are L apart, the baseline A + that below the top;
// - React Native's CustomLineHeightSpan (0.88) makes the line ceil(L) pixels and puts ceil(leading / 2) above the ascent.
// With `line-height: normal` there is no leading: the line is A + D and the baseline A in both.
// So a set line height that is not a whole number of device pixels (20px at 2.625 is 52.5) draws its glyphs up to a pixel
// lower and makes each line half a pixel taller in the port (iteration 2: the schedule's p rows 2px low, every row
// 0.5px long). T moves the glyphs by the whole-pixel difference and takes the extra height of its lines back from its
// bottom margin, so the boxes after it start where Blink puts them. Within a paragraph of several lines each line stays
// ceil(L) apart (React Native has no fractional line pitch); the remaining drift is noted in MAPPING.md.
export function lineMetrics(size, lineHeight) {
  const dpr = PixelRatio.get();
  const fontPx = size * dpr;
  const A = Math.round(fontPx * ASCENT);
  const D = Math.round(fontPx * DESCENT);
  if (lineHeight == null) return { dpr, shiftPx: 0, extraPx: 0, rnLineHeight: (A + D) / dpr - 1e-4 };
  const f32 = Math.fround;
  const rnL = Math.ceil(f32(f32(lineHeight) * f32(dpr)));
  const rnAsc = A + Math.ceil((rnL - (A + D)) / 2);
  const blinkL = Math.floor(lineHeight * dpr * 64) / 64;
  const halfLeading = Math.floor(((blinkL - (A + D)) / 2) * 64) / 64;
  const blinkAsc = A + Math.floor(halfLeading);
  return { dpr, shiftPx: blinkAsc - rnAsc, extraPx: rnL - blinkL, rnLineHeight: lineHeight };
}

const InText = React.createContext(false);

/** Text with the CSS defaults of the original: `lineHeight` normal unless given, no font padding, glyphs and line boxes
 * placed the way Blink places them (lineMetrics). Nested T (inline spans) only style their run. */
export const T = ({ style, size = 16, lineHeight, weight, color, children, onTextLayout, ...rest }) => {
  const nested = React.useContext(InText);
  const [lines, setLines] = React.useState(1);
  const m = lineMetrics(size, lineHeight);
  const own = {
    fontSize: size,
    lineHeight: m.rnLineHeight,
    includeFontPadding: false,
    textAlignVertical: 'center',
    ...(weight ? { fontWeight: String(weight) } : null),
    ...(color ? { color } : null),
  };
  if (nested) return h(Text, { ...rest, style: [own, style] }, children);
  const flat = StyleSheet.flatten(style) ?? {};
  const fix = {};
  if (m.shiftPx) fix.transform = [{ translateY: m.shiftPx / m.dpr }, ...(flat.transform ?? [])];
  if (m.extraPx) {
    const mb = flat.marginBottom ?? flat.marginVertical ?? flat.margin ?? 0;
    fix.marginBottom = mb - (lines * m.extraPx) / m.dpr;
  }
  return h(
    InText.Provider,
    { value: true },
    h(
      Text,
      {
        // CSS wraps greedily, each line as full as it fits (CSS Text 3, 5.1); Android's default high-quality break
        // strategy balances a paragraph and breaks earlier (Layout.BREAK_STRATEGY_HIGH_QUALITY). (Iteration 1: the About
        // paragraph took 10 lines in the port, 9 in the original.)
        textBreakStrategy: 'simple',
        ...rest,
        onTextLayout: (e) => {
          const n = e.nativeEvent.lines.length || 1;
          if (n !== lines) setLines(n);
          onTextLayout?.(e);
        },
        style: [own, style, fix],
      },
      children,
    ),
  );
};

const TAGS = { path: Path, circle: Circle, rect: Rect };
const toNumber = (v) => (/^-?[\d.]+$/.test(v) ? Number(v) : v);

/** ion-icon: an ionicons SVG at `size` (its font-size: the icon box is 1em square, icon.css), in `color`. Hidden from
 * accessibility like Ionic's aria-hidden icons unless `label` is given (the schedule's star has aria-label="Favorite"). */
export const Icon = ({ name, size = 16, color = '#000', style, label }) => {
  const els = ICONS[name];
  if (!els) throw new Error(`icon ${name}`);
  return h(
    View,
    {
      style: [{ width: size, height: size }, style],
      ...(label
        ? { accessible: true, accessibilityLabel: label, accessibilityRole: 'image' }
        : { importantForAccessibility: 'no-hide-descendants', accessible: false }),
      pointerEvents: 'none',
    },
    h(
      Svg,
      { width: size, height: size, viewBox: '0 0 512 512', fill: color, stroke: color, strokeWidth: 1 },
      els.map(([tag, props], i) => {
        const p = {};
        for (const [k, v] of Object.entries(props)) p[k] = v === 'currentColor' ? color : toNumber(v);
        // ionicons' `.ionicon { fill: currentColor; stroke: currentColor }` reaches every shape; given on each shape, not
        // only on the root (iteration 2: the filled star drew black, the root's fill did not reach it)
        if (p.fill === undefined) p.fill = color;
        if (p.stroke === undefined) p.stroke = color;
        return h(TAGS[tag], { key: i, ...p });
      }),
    ),
  );
};

// Material shadows exactly as @ionic/core writes them (React Native 0.88 draws CSS box-shadow lists on Android).
export const SHADOW = {
  // header.md.css .header-md, footer.md.css .footer-md
  header: '0 2px 4px -1px rgba(0, 0, 0, 0.2), 0 4px 5px 0 rgba(0, 0, 0, 0.14), 0 1px 10px 0 rgba(0, 0, 0, 0.12)',
  // button.md.css .button-solid, card.md.css, toggle.md.css handle, speaker-detail.scss .md .speaker-background
  button: '0 3px 1px -2px rgba(0, 0, 0, 0.2), 0 2px 2px 0 rgba(0, 0, 0, 0.14), 0 1px 5px 0 rgba(0, 0, 0, 0.12)',
  // fab-button.md.css, toast.md.css
  fab: '0 3px 5px -1px rgba(0, 0, 0, 0.2), 0 6px 10px 0 rgba(0, 0, 0, 0.14), 0 1px 18px 0 rgba(0, 0, 0, 0.12)',
  // popover.md.css
  popover: '0 5px 5px -3px rgba(0, 0, 0, 0.2), 0 8px 10px 1px rgba(0, 0, 0, 0.14), 0 3px 14px 2px rgba(0, 0, 0, 0.12)',
  // alert.md.css .alert-wrapper
  alert: '0 11px 15px -7px rgba(0, 0, 0, 0.2), 0 24px 38px 3px rgba(0, 0, 0, 0.14), 0 9px 46px 8px rgba(0, 0, 0, 0.12)',
  // menu.md.css :host(.menu-type-overlay) .menu-inner
  menu: '4px 0px 16px rgba(0, 0, 0, 0.18)',
};

/** The size of the area the original's WebView covers (the window below the cutout, above the navigation bar): CSS `vh`
 * and the percentage heights of the pages are fractions of it. Set by the root view's onLayout. */
export const ViewportContext = React.createContext({ width: 411.43, height: 800 });
export const useViewport = () => React.useContext(ViewportContext);

/** Hides a subtree from accessibility while an overlay or the menu sets aria-hidden on it (utils/overlays.js
 * setRootAriaHidden, menu.js contentEl aria-hidden). */
export const a11yHidden = (hidden) => (hidden ? { importantForAccessibility: 'no-hide-descendants' } : null);
