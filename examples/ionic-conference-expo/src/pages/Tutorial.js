// pages/tutorial/tutorial.html, tutorial.scss, tutorial.ts
import { useFocusEffect } from '@react-navigation/native';
import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import * as Preferences from '../services/storage';
import { useTheme } from '../theme';
import { Icon, T, h, useViewport } from '../ui/core';
import { Page } from '../ui/page';
import { Header, Toolbar, ToolbarTextButton } from '../ui/toolbar';

const IMAGES = [
  require('../assets/img/ica-slidebox-img-1.png'),
  require('../assets/img/ica-slidebox-img-2.png'),
  require('../assets/img/ica-slidebox-img-3.png'),
  require('../assets/img/ica-slidebox-img-4.png'),
];
// the PNGs are 420 x 420 (no srcset: 420 CSS px)
const IMAGE_SIZE = 420;

/** tutorial.scss p: padding 0 40px, --ion-text-color-step-400 (#60646b), 14px, line-height 1.5; `b` weight 500 in the
 * text colour. The p's own margins are 1em (14px), the browser's default. */
const P = ({ children }) => {
  const theme = useTheme();
  return h(
    T,
    // the padding is the p's own: its box, and so the node Chrome reports, spans the slide
    { size: 14, lineHeight: 21, color: theme.tutorialP, style: { paddingHorizontal: 40, marginVertical: 14, alignSelf: 'stretch', textAlign: 'center' } },
    children,
  );
};
const B = ({ children }) => {
  const theme = useTheme();
  return h(Text, { style: { fontWeight: '500', color: theme.text } }, children);
};

export default function TutorialPage() {
  const theme = useTheme();
  const menu = useMenu();
  const viewport = useViewport();
  const [size, setSize] = React.useState(null);

  const startApp = () => {
    navigateByUrl('/app/tabs/schedule', { replaceUrl: true }).then(() => Preferences.set('ion_did_tutorial', 'true'));
  };

  // ionViewWillEnter / ionViewWillLeave
  useFocusEffect(
    React.useCallback(() => {
      Preferences.get('ion_did_tutorial').then((value) => {
        if (value === 'true') navigateByUrl('/app/tabs/schedule', { replaceUrl: true });
      });
      menu.setEnabled(false);
      return () => menu.setEnabled(true);
    }, []),
  );

  // .slide-title: margin-top 2.8rem (44.8px), the h2's margin-bottom 10px, 1.5rem, weight 500, line-height 1.2
  // (typography.css h2; tutorial.scss b weight 500). The .slide is a centred flex column (align-items: center), so the
  // h2 is as wide as its text, not the slide (CSS Flexbox 9.4: no stretch)
  const title = (children) =>
    h(T, { size: 24, lineHeight: 28.8, weight: 500, color: theme.text, accessibilityRole: 'header', style: { marginTop: 44.8, marginBottom: 10, textAlign: 'center' } }, children);

  const slide = (i, children) => {
    const w = size.width;
    // .slide-image: max-width 80%, max-height 50% (of the slide), the PNG's own size otherwise; margin-top -5vh
    const img = Math.min(IMAGE_SIZE, 0.8 * w, 0.5 * size.height);
    return h(
      View,
      { key: i, style: { width: w, height: size.height, alignItems: 'center', justifyContent: 'center' } },
      h(Image, { source: IMAGES[i], accessible: false, importantForAccessibility: 'no', style: { width: img, height: img, marginTop: -0.05 * viewport.height } }),
      children,
    );
  };

  return h(
    Page,
    null,
    h(
      Header,
      { noBorder: true },
      h(Toolbar, {
        transparent: true,
        end: h(ToolbarTextButton, {
          text: 'Skip',
          // color="primary"; d17-tutorial-skip: the medium grey instead
          textColor: defect('d17-tutorial-skip') ? theme.medium : theme.primary,
          onPress: startApp,
        }),
      }),
    ),
    h(
      View,
      { style: { flex: 1 }, onLayout: (e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height }) },
      size
        ? h(
            ScrollView,
            { horizontal: true, pagingEnabled: true, showsHorizontalScrollIndicator: false, style: { flex: 1 } },
            slide(
              0,
              [
                h(View, { key: 't' }, title(['Welcome to ', h(B, { key: 'b' }, 'ICA')])),
                h(P, { key: 'p' }, 'The ', h(B, null, 'ionic conference app'), ' is a practical preview of the ionic framework in action, and a demonstration of proper code use.'),
              ],
            ),
            slide(1, [
              h(View, { key: 't' }, title('What is Ionic?')),
              h(P, { key: 'p' }, h(B, null, 'Ionic Framework'), ' is an open source SDK that enables developers to build high quality mobile apps with web technologies like HTML, CSS, and JavaScript.'),
            ]),
            slide(2, [
              h(View, { key: 't' }, title('What is Ionic Appflow?')),
              h(P, { key: 'p' }, h(B, null, 'Ionic Appflow'), ' is a powerful set of services and features built on top of Ionic Framework that brings a totally new level of app development agility to mobile dev teams.'),
            ]),
            slide(3, [
              h(View, { key: 't' }, title('Ready to Play?')),
              // ion-button fill="clear": margin 4px 2px, min-height 36px, padding 8px 1.1em, 0.875rem weight 500, 0.06em,
              // uppercase, primary; its end icon 1.35em with margins 0.3em / -0.2em (button.md.css, button.css)
              h(
                Pressable,
                {
                  key: 'c',
                  onPress: startApp,
                  accessibilityRole: 'button',
                  accessibilityLabel: 'CONTINUE',
                  android_ripple: { color: theme.primaryRgba(0.16), foreground: true },
                  style: { marginVertical: 4, marginHorizontal: 2, minHeight: 36, paddingVertical: 8, paddingHorizontal: 15.4, borderRadius: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
                },
                h(T, { size: 14, lineHeight: 14, weight: 500, color: theme.primary, importantForAccessibility: 'no', style: { letterSpacing: 0.84 } }, 'CONTINUE'),
                h(Icon, { name: 'arrow-forward', size: 18.9, color: theme.primary, style: { marginLeft: 4.2, marginRight: -2.8 } }),
              ),
            ]),
          )
        : null,
    ),
  );
}
