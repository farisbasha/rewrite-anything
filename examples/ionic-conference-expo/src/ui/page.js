// .ion-page (core.css: a flex column filling its outlet) and ion-content (content.css: --background
// var(--ion-background-color, #fff), --color var(--ion-text-color, #000), scrolls on y).
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
import { h } from './core';

export const Page = ({ children, style }) => {
  const theme = useTheme();
  return h(View, { style: [{ flex: 1, backgroundColor: theme.background }, style] }, children);
};

export const Content = ({ children, scroll = true, contentStyle, style, scrollRef }) => {
  const theme = useTheme();
  if (!scroll) return h(View, { style: [{ flex: 1, backgroundColor: theme.background }, style] }, children);
  return h(
    ScrollView,
    {
      ref: scrollRef,
      style: [{ flex: 1, backgroundColor: theme.background }, style],
      contentContainerStyle: contentStyle,
      keyboardShouldPersistTaps: 'handled',
    },
    children,
  );
};
