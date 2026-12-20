// Colours of Ionic's material design mode as the original resolves them, light and dark.
//
// Light: the original sets no palette, so every `var(--ion-x, fallback)` of @ionic/core 9.1.0 resolves to its literal
// fallback, except the colours `:root` defines in core.css (`--ion-color-primary` and the other named colours) and the app's
// own `src/theme/variables.scss`. Dark: `css/palettes/dark.class.css`, `.ion-palette-dark.md` (the class
// `app.component.ts` toggles on <html>), which also defines the `--ion-background-color-step-*` and
// `--ion-text-color-step-*` steps. Each value below names the CSS rule it comes from (component files are
// `dist/collection/components/<c>/<c>.md.css`).
import React from 'react';

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

// src/theme/variables.scss: the app's own colours, the same in light and dark (`:root`, no dark override)
const APP_COLORS = {
  favorite: '#69bb7b',
  twitter: '#1da1f4',
  instagram: '#9537bc',
  vimeo: '#23b6ea',
  facebook: '#3b5998',
};
// variables.scss `--ion-color-<track>`; Ionic is `var(--ion-color-primary)`, resolved per palette below
const TRACKS = {
  angular: '#ac282b',
  communication: '#8e8d93',
  tooling: '#fe4c52',
  services: '#fd8b2d',
  design: '#fed035',
  workshop: '#69bb7b',
  food: '#3bc7c4',
  documentation: '#b16be3',
  navigation: '#6600cc',
};

const light = {
  dark: false,
  // core.css :root
  primary: '#0054e9',
  primaryContrast: '#ffffff',
  medium: '#636469',
  light: '#f4f5f8',
  lightContrast: '#000000',
  darkColor: '#222428',
  darkContrast: '#ffffff',
  warning: '#ffc409',
  danger: '#c5000f',
  success: '#2dd55b',
  // --ion-background-color / --ion-text-color unset: fallbacks #fff and #000 (content.css, item.md.css)
  background: '#ffffff',
  text: '#000000',
  textRgb: '0, 0, 0',
  // toolbar.md.css: --background var(--ion-toolbar-background, var(--ion-background-color, #fff)),
  // --color var(--ion-toolbar-color, var(--ion-text-color, #424242))
  toolbarBackground: '#ffffff',
  toolbarColor: '#424242',
  // item.md.css --background var(--ion-item-background, var(--ion-background-color, #fff))
  itemBackground: '#ffffff',
  // item.md.css --border-color: ... var(--ion-background-color-step-150, rgba(0, 0, 0, 0.13))
  itemBorder: 'rgba(0, 0, 0, 0.13)',
  // item-divider.md.css --color var(--ion-color-step-400, var(--ion-text-color-step-600, #999999))
  dividerColor: '#999999',
  // label.md.css ::slotted(p) var(--ion-color-step-600, var(--ion-text-color-step-400, #666666))
  labelP: '#666666',
  // card.md.css --background var(--ion-card-background, var(--ion-item-background, var(--ion-background-color, #fff)))
  cardBackground: '#ffffff',
  // card.md.css --color ... var(--ion-text-color-step-450, #737373)
  cardColor: '#737373',
  // tab-bar.md.css
  tabBarBackground: '#ffffff',
  tabBarBorder: 'rgba(0, 0, 0, 0.07)',
  tabBarColor: '#595959',
  // app.component.scss: ion-menu.md ion-list-header, ion-item ion-icon var(--ion-text-color-step-350, #5f6368)
  menuMuted: '#5f6368',
  // app.component.scss, speaker-list.scss, speaker-detail.scss: var(--ion-background-color-step-150, #d7d8da)
  rule: '#d7d8da',
  // tutorial.scss p: var(--ion-text-color-step-400, #60646b)
  tutorialP: '#60646b',
  // schedule.scss ion-fab-button --background var(--ion-background-color-step-150, #ffffff)
  fabBackground: '#ffffff',
  // input.md.css / textarea.md.css / select.md.css fill="solid"
  fillBackground: '#f2f2f2', // var(--ion-background-color-step-50, #f2f2f2)
  fillBorder: '#808080', // var(--ion-background-color-step-500, gray)
  fillFocusBackground: '#d9d9d9', // .has-focus: var(--ion-background-color-step-150, #d9d9d9)
  fillFocusBorder: '#404040', // .has-focus: var(--ion-background-color-step-750, #404040)
  helperText: '#4d4d4d', // var(--ion-text-color-step-300, #4d4d4d)
  selectIcon: '#808080', // select.md.css .select-icon var(--ion-text-color-step-500, gray)
};

const dark = {
  dark: true,
  // dark.class.css .ion-palette-dark
  primary: '#4d8dff',
  primaryContrast: '#000000',
  medium: '#989aa2',
  light: '#222428',
  lightContrast: '#ffffff',
  darkColor: '#f4f5f8',
  darkContrast: '#000000',
  warning: '#ffce31',
  danger: '#f24c58',
  success: '#2dd55b', // not redefined by the dark palette: core.css :root
  // .ion-palette-dark.md
  background: '#121212',
  text: '#ffffff',
  textRgb: '255, 255, 255',
  toolbarBackground: '#1f1f1f', // --ion-toolbar-background
  toolbarColor: '#ffffff', // --ion-toolbar-color unset: --ion-text-color
  itemBackground: '#1e1e1e', // --ion-item-background
  itemBorder: '#363636', // --ion-background-color-step-150
  dividerColor: '#717171', // --ion-text-color-step-600
  labelP: '#a0a0a0', // --ion-text-color-step-400
  cardBackground: '#1e1e1e', // --ion-card-background
  cardColor: '#949494', // --ion-text-color-step-450
  tabBarBackground: '#1f1f1f', // --ion-tab-bar-background
  tabBarBorder: '#363636', // --ion-background-color-step-150
  tabBarColor: '#acacac', // --ion-text-color-step-350
  menuMuted: '#acacac', // --ion-text-color-step-350
  rule: '#363636', // --ion-background-color-step-150
  tutorialP: '#a0a0a0', // --ion-text-color-step-400
  fabBackground: '#363636', // --ion-background-color-step-150
  fillBackground: '#1e1e1e', // --ion-background-color-step-50
  fillBorder: '#898989', // --ion-background-color-step-500
  fillFocusBackground: '#363636', // --ion-background-color-step-150
  fillFocusBorder: '#c4c4c4', // --ion-background-color-step-750
  helperText: '#b8b8b8', // --ion-text-color-step-300
  selectIcon: '#898989', // --ion-text-color-step-500
};

for (const p of [light, dark]) {
  Object.assign(p, APP_COLORS);
  p.tracks = { ionic: p.primary, ...TRACKS };
  p.primaryRgba = (a) => rgba(p.primary, a);
  p.textRgba = (a) => `rgba(${p.textRgb}, ${a})`;
}

export const PALETTES = { light, dark };

export const ThemeContext = React.createContext(light);
export const useTheme = () => React.useContext(ThemeContext);

/** The colour of a session's first track, as `ion-item-sliding[track=<name>]` in schedule.scss. */
export const trackColor = (theme, trackName) => theme.tracks[String(trackName).toLowerCase()];
