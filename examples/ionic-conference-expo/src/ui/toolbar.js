// ion-header, ion-toolbar, ion-title, ion-buttons, ion-button (in a toolbar), ion-menu-button, ion-back-button,
// ion-footer in material design mode (@ionic/core 9.1.0 *.md.css). Sizes in CSS px = dp (the WebView's device-width
// viewport, initial-scale 1, src/index.html).
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, SHADOW, T, h } from './core';

const ToolbarColor = React.createContext(null);
const useToolbarColor = () => {
  const theme = useTheme();
  return React.useContext(ToolbarColor) ?? theme.toolbarColor;
};

/** ion-header: z-index 10 above the content, the md shadow unless `ion-no-border` (header.md.css). `overlay`: a header
 * whose toolbar is `position: absolute` (about.scss, speaker-detail.scss), so it takes no room. */
export const Header = ({ noBorder, overlay, children }) =>
  h(
    View,
    {
      style: [
        { zIndex: 10 },
        noBorder ? null : { boxShadow: SHADOW.header },
        overlay ? { position: 'absolute', top: 0, left: 0, right: 0 } : null,
      ],
    },
    children,
  );

export const Footer = ({ children }) => h(View, { style: { zIndex: 10, boxShadow: SHADOW.header } }, children);

/** ion-toolbar: min-height 56px, flex row, items centred (toolbar.md.css). `transparent`: --background transparent;
 * `color`: --color (white over the photos). `endLastSlot`: the end buttons carry `.buttons-last-slot` (4px end margin,
 * toolbar.md.scss); the toolbar sets that class once, in componentWillLoad (toolbar.tsx), so end buttons rendered later
 * (inside an `@if` that waits for data) never get it. */
export const Toolbar = ({ start, end, children, transparent, color, endLastSlot = true }) => {
  const theme = useTheme();
  return h(
    ToolbarColor.Provider,
    { value: color ?? theme.toolbarColor },
    h(
      View,
      {
        style: {
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: transparent ? 'transparent' : theme.toolbarBackground,
        },
      },
      // slot="start" (order 2), the title (order 3, flex 1), slot="end" (order 6)
      start ? h(View, { style: { flexDirection: 'row', alignItems: 'center', marginLeft: 4 } }, start) : null,
      h(View, { style: { flex: 1, minWidth: 0 } }, children ?? null),
      end ? h(View, { style: { flexDirection: 'row', alignItems: 'center', marginRight: endLastSlot ? 4 : 0 } }, end) : null,
    ),
  );
};

/** ion-title md: padding 0 20px, 1.25rem, weight 500, letter-spacing 0.0125em, one line with ellipsis (title.md.css). */
export const Title = ({ children }) => {
  const color = useToolbarColor();
  return h(
    View,
    { style: { paddingHorizontal: 20 } },
    h(T, { size: 20, weight: 500, color, numberOfLines: 1, style: { letterSpacing: 0.25 } }, children),
  );
};

const ripple = (color) => ({ color, borderless: false, foreground: true });

/** An icon-only clear ion-button in ion-buttons: 3rem square, round, icon 1.8em of the 0.875rem button font = 25.2px
 * (buttons.md.css `.button-has-icon-only.button-clear`, `ion-icon[slot=icon-only]`). Ionic moves the aria-label to the
 * inner native button (button.js), so the pressable carries it. `iconInSpan`: the schedule's filter icon sits in a span
 * whose line box (line-height 1 of 14px, strut ascent 12 below the line top, descent 2) puts the icon 1px higher than a
 * centred icon. */
export const ToolbarIconButton = ({ icon, label, onPress, iconInSpan, color, onLayoutRef }) => {
  const toolbarColor = useToolbarColor();
  const c = color ?? toolbarColor;
  return h(
    Pressable,
    {
      ref: onLayoutRef,
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: label,
      android_ripple: ripple('rgba(127,127,127,0.16)'),
      style: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    },
    h(Icon, { name: icon, size: 25.2, color: c, style: iconInSpan ? { marginTop: -2 } : null }),
  );
};

/** ion-menu-button md: 3rem square, font-size 1.5rem, the menu-sharp icon, aria-label "menu" (menu-button.js). */
export const MenuButtonView = ({ onPress, color }) => {
  const toolbarColor = useToolbarColor();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: 'menu',
      android_ripple: ripple('rgba(127,127,127,0.16)'),
      style: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    },
    h(Icon, { name: 'menu-sharp', size: 24, color: color ?? toolbarColor }),
  );
};

/** ion-back-button md: icon only (no text in md, back-button.js backButtonText), 48px square, --icon-font-size 1.5rem,
 * arrow-back-sharp, aria-label "back". */
export const BackButton = ({ onPress, color }) => {
  const toolbarColor = useToolbarColor();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: 'back',
      android_ripple: ripple('rgba(127,127,127,0.16)'),
      style: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    },
    h(Icon, { name: 'arrow-back-sharp', size: 24, color: color ?? toolbarColor }),
  );
};

/** A text ion-button in ion-buttons (fill clear): padding 3px 8px, min-height 32px, margin 0 2px, radius 2px, 0.875rem,
 * weight 500 (bold when `strong`), letter-spacing 0.06em, uppercase (buttons.md.css, button.md.css). `textColor`: the
 * button's `color` attribute (ion-color base); otherwise the toolbar colour. `capitalize`: schedule-filter.scss
 * `.md ion-toolbar ion-button { letter-spacing: 0; text-transform: capitalize }`. */
export const ToolbarTextButton = ({ text, onPress, textColor, strong, capitalize, style }) => {
  const toolbarColor = useToolbarColor();
  const label = capitalize ? text.replace(/\b\w/g, (c) => c.toUpperCase()) : text.toUpperCase();
  return h(
    Pressable,
    {
      onPress,
      accessibilityRole: 'button',
      accessibilityLabel: label,
      android_ripple: ripple('rgba(127,127,127,0.16)'),
      style: [
        { minHeight: 32, paddingVertical: 3, paddingHorizontal: 8, marginHorizontal: 2, borderRadius: 2 },
        { overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
        style,
      ],
    },
    h(
      T,
      {
        size: 14,
        lineHeight: 14, // .button-native line-height: 1
        weight: strong ? 700 : 500,
        color: textColor ?? toolbarColor,
        importantForAccessibility: 'no',
        style: { letterSpacing: capitalize ? 0 : 0.84 },
      },
      label,
    ),
  );
};
