// Shared drawing helpers: text with CSS line heights, ionicons, the material shadows of @ionic/core 9.1.0.
// Written without JSX so every file can be checked with `node --check` (no Babel on the machine that writes the port).
import React from 'react';
import { PixelRatio, Text, View } from 'react-native';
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

/** Text with the CSS defaults of the original: `lineHeight` normal unless given, no font padding. */
export const T = ({ style, size = 16, lineHeight, weight, color, children, ...rest }) =>
  h(
    Text,
    {
      // CSS wraps greedily, each line as full as it fits (CSS Text 3, 5.1); Android's default high-quality break
      // strategy balances a paragraph and breaks earlier (Layout.BREAK_STRATEGY_HIGH_QUALITY). (Iteration 1: the About
      // paragraph took 10 lines in the port, 9 in the original.)
      textBreakStrategy: 'simple',
      ...rest,
      style: [
        {
          fontSize: size,
          lineHeight: lineHeight ?? normalLineHeight(size),
          includeFontPadding: false,
          textAlignVertical: 'center',
          ...(weight ? { fontWeight: String(weight) } : null),
          ...(color ? { color } : null),
        },
        style,
      ],
    },
    children,
  );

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
