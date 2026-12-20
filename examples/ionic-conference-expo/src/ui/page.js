// .ion-page (core.css: a flex column filling its outlet) and ion-content (content.css: --background
// var(--ion-background-color, #fff), --color var(--ion-text-color, #000), scrolls on y).
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { h } from './core';

// The height of the tab bar a page sits above (ion-tabs), 0 outside the tabs. The tab bar is laid over the bottom of the
// tab pages (ui/tabs.js) so that a `fullscreen` ion-content can scroll under it.
export const TabInset = React.createContext(0);
export const useTabInset = () => React.useContext(TabInset);

/** `fullscreen` (ion-content fullscreen="true"): the page reaches under the tab bar; otherwise it ends at the tab bar. */
export const Page = ({ children, style, fullscreen }) => {
  const theme = useTheme();
  const inset = useTabInset();
  return h(View, { style: [{ flex: 1, backgroundColor: theme.background }, fullscreen ? null : { paddingBottom: inset }, style] }, children);
};

/**
 * ion-content. `fullscreen`: its scroll element runs under the tab bar, with the bar's height added to its bottom
 * padding (content.css `.inner-scroll { bottom: calc(var(--offset-bottom) * -1); padding-bottom: ... + var(--offset-bottom) }`,
 * content.js readDimensions: the page element is ion-tabs). A row behind the tab bar is then inside the scroll view, as
 * it is inside the original's scroll element. (Iteration 2: the schedule's and speakers' last rows, clipped in the port,
 * whole in the original.) The header's offset (top) is not mirrored: at the registered scroll positions no row is
 * under the header.
 */
export const Content = ({ children, scroll = true, contentStyle, style, scrollRef, fullscreen }) => {
  const theme = useTheme();
  const inset = useTabInset();
  if (!scroll) return h(View, { style: [{ flex: 1, backgroundColor: theme.background }, style] }, children);
  return h(
    ScrollView,
    {
      ref: scrollRef,
      style: [{ flex: 1, backgroundColor: theme.background }, style],
      contentContainerStyle: fullscreen ? [contentStyle, { paddingBottom: (StyleSheet.flatten(contentStyle)?.paddingBottom ?? StyleSheet.flatten(contentStyle)?.padding ?? 0) + inset }] : contentStyle,
      keyboardShouldPersistTaps: 'handled',
    },
    children,
  );
};
