// ion-tab-bar / ion-tab-button md (tab-bar.md.css, tab-button.md.css) for tabs-page.html: 56px high plus a 1px top border
// (box-sizing content-box), buttons flex 1 up to 168px, centred; layout icon-top: a 22px icon (margin 6px 0 2px) over a
// 12px label (margin 0 0 6px, letter-spacing 0.03em); colour --ion-text-color-step-350, primary when selected.
import { StackActions } from '@react-navigation/native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, T, h, cssBorder } from './core';

/** 56px and the 1px top border as Blink draws it. */
export const TAB_BAR_HEIGHT = 56 + cssBorder(1);

const TABS = {
  ScheduleTab: { title: 'Schedule', icon: 'calendar' },
  SpeakersTab: { title: 'Speakers', icon: 'people' },
  MapTab: { title: 'Map', icon: 'location' },
  AboutTab: { title: 'About', icon: 'information-circle' },
};

export function TabBar({ state, navigation }) {
  const theme = useTheme();
  return h(
    View,
    {
      accessibilityRole: 'tablist',
      // laid over the bottom of the tab pages (ui/page.js TabInset): pages end above it, fullscreen content runs under it
      style: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        // content-box: 56px inside a 1px top border drawn in device pixels (cssBorder)
        height: TAB_BAR_HEIGHT,
        borderTopWidth: cssBorder(1),
        borderTopColor: theme.tabBarBorder,
        backgroundColor: theme.tabBarBackground,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
      },
    },
    state.routes.map((route, index) => {
      const focused = state.index === index;
      const tab = TABS[route.name];
      const color = focused ? theme.primary : theme.tabBarColor;
      const onPress = () => {
        if (focused) {
          // ion-tabs: selecting the tab in front again goes back to the tab's root page
          const stack = route.state;
          if (stack?.key && stack.index > 0) navigation.dispatch({ ...StackActions.popToTop(), target: stack.key });
        } else {
          navigation.navigate(route.name);
        }
      };
      return h(
        Pressable,
        {
          key: route.key,
          onPress,
          accessibilityRole: 'tab',
          accessibilityLabel: tab.title,
          accessibilityState: { selected: focused },
          android_ripple: { color: theme.primaryRgba(0.16), borderless: false, foreground: true },
          style: { flex: 1, maxWidth: 168, height: 56, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
        },
        h(Icon, { name: tab.icon, size: 22, color, style: { marginTop: 6, marginBottom: 2 } }),
        h(T, { size: 12, color, numberOfLines: 1, importantForAccessibility: 'no', style: { marginBottom: 6, letterSpacing: 0.36 } }, tab.title),
      );
    }),
  );
}
