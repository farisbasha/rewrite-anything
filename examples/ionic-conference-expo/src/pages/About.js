// pages/about/about.html, about.scss, about.ts and pages/about-popover/about-popover.ts
import React from 'react';
import { ImageBackground, Linking, View } from 'react-native';
import { useMenu } from '../AppMenu';
import { navigateByUrl } from '../nav';
import { defect } from '../rwaDefect';
import { onRwaPress } from '../rwaRoute';
import { mediumDate, yearOf } from '../services/conference';
import { useTheme } from '../theme';
import { T, h, useViewport } from '../ui/core';
import { SelectRow } from '../ui/forms';
import { Item, List } from '../ui/list';
import { useOverlays } from '../ui/overlays';
import { Content, Page } from '../ui/page';
import { Header, MenuButtonView, Toolbar, ToolbarIconButton } from '../ui/toolbar';

const PHOTOS = {
  madison: require('../assets/img/about/madison.jpg'),
  austin: require('../assets/img/about/austin.jpg'),
  chicago: require('../assets/img/about/chicago.jpg'),
  seattle: require('../assets/img/about/seattle.jpg'),
};
const LOCATIONS = [
  ['madison', 'Madison, WI'],
  ['austin', 'Austin, TX'],
  ['chicago', 'Chicago, IL'],
  ['seattle', 'Seattle, WA'],
];

/** PopoverPage: an ion-list of five button items (md: padding 8px 0, default inner borders). */
function AboutPopover({ dismiss }) {
  const theme = useTheme();
  const close = (url) => {
    Linking.openURL(url).catch(() => {});
    dismiss();
  };
  const support = () => {
    navigateByUrl('/support');
    dismiss();
  };
  const rows = [
    ['Learn Ionic', () => close('https://ionicframework.com/getting-started')],
    ['Documentation', () => close('https://ionicframework.com/docs/')],
    ['Showcase', () => close('https://showcase.ionicframework.com')],
    ['GitHub Repo', () => close('https://github.com/ionic-team/ionic-framework')],
    ['Support', support],
  ];
  return h(
    List,
    null,
    rows.map(([text, onPress]) =>
      h(Item, {
        key: text,
        onPress,
        accessibilityRole: 'button',
        accessibilityLabel: text,
        hideChildren: true,
        children: h(View, { style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, color: theme.text }, text)),
      }),
    ),
  );
}

/** h3 with .ion-padding-top .ion-padding-start: padding 16px 0 0 16px, margin 0 0 10px (about.scss margin-top 0,
 * typography.css margin-bottom 10px), 1.375rem, weight 500, line-height 1.2. */
const H3 = ({ children }) => {
  const theme = useTheme();
  // the paddings are the h3's own, so its box (the heading node Chrome reports) spans the page from the top padding
  return h(T, {
    size: 22,
    lineHeight: 26.4,
    weight: 500,
    color: theme.text,
    accessibilityRole: 'header',
    style: { paddingTop: 16, paddingLeft: 16, marginBottom: 10 },
    children,
  });
};

export default function AboutPage() {
  const theme = useTheme();
  const menu = useMenu();
  const overlays = useOverlays();
  const viewport = useViewport();
  const [location, setLocation] = React.useState(defect('d13-about-location') ? 'austin' : 'madison');
  // conferenceDate '2047-05-17'; d12-about-date: one day later
  const [conferenceDate] = React.useState(defect('d12-about-date') ? '2047-05-18' : '2047-05-17');
  const [pageHeight, setPageHeight] = React.useState(null);
  const optionsRef = React.useRef(null);

  const presentPopover = React.useCallback(() => {
    // the popover is placed under the pressed button (reference "trigger": the event target's box)
    const show = (x, y, width, height) =>
      overlays.present('popover', { component: AboutPopover, anchor: { x, y, width, height }, viewport });
    if (optionsRef.current?.measureInWindow) {
      optionsRef.current.measureInWindow((x, y, width, height) => {
        // measureInWindow is in window coordinates; the overlays are laid out in the root view below the cutout
        rootOffset((ox, oy) => show(x - ox, y - oy, width, height));
      });
    } else {
      show(viewport.width - 52, 4, 48, 48);
    }
  }, [overlays, viewport]);
  React.useEffect(() => onRwaPress('about-popover', presentPopover), [presentPopover]);

  const rootRef = React.useRef(null);
  const rootOffset = (cb) => {
    if (rootRef.current?.measureInWindow) rootRef.current.measureInWindow((x, y) => cb(x, y));
    else cb(0, 0);
  };

  const selectLocation = () =>
    overlays.present('alert', {
      header: 'Select a Location',
      inputs: undefined,
      buttons: [
        ...LOCATIONS.map(([value, label]) => ({ text: label, handler: () => setLocation(value) })),
        { text: 'Cancel', role: 'cancel' },
      ],
    });

  const date = mediumDate(conferenceDate);
  const labelText = LOCATIONS.find(([v]) => v === location)[1];

  return h(
    Page,
    null,
    h(
      View,
      {
        ref: rootRef,
        style: { flex: 1 },
        onLayout: (e) => setPageHeight(e.nativeEvent.layout.height),
      },
      h(
        Content,
        null,
        // .about-header: height 30% of the content, the four photos stacked, only the selected one opaque
        h(
          View,
          { style: { height: (pageHeight ?? viewport.height) * 0.3 } },
          LOCATIONS.map(([value]) =>
            h(ImageBackground, {
              key: value,
              source: PHOTOS[value],
              resizeMode: 'cover',
              accessible: false,
              importantForAccessibility: 'no-hide-descendants',
              style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: location === value ? 1 : 0 },
            }),
          ),
        ),
        // .about-info: margin-top -10px, radius 10px, --ion-background-color, above the photo
        h(
          View,
          { style: { marginTop: -10, borderRadius: 10, backgroundColor: theme.background, zIndex: 2 } },
          h(H3, null, 'About'),
          // p: padding 0 16px, margin 1em 0, line-height 130%, --ion-color-dark. Its 16px top margin collapses with the
          // h3's 10px bottom margin (CSS 2.2 8.3.1, adjoining block margins): 16px between them, not 26
          h(
            T,
            { size: 16, lineHeight: 20.8, color: theme.darkColor, style: { paddingHorizontal: 16, marginTop: 16 - 10, marginBottom: 16 } },
            `The Ionic Conference is a one-day event happening on ${date}, featuring talks from the Ionic team. The conference focuses on building applications with Ionic Framework, including topics such as app migration to the latest version, Angular best practices, Webpack, Sass, and other technologies commonly used in the Ionic ecosystem. Tickets are completely sold out, and we're expecting over 1,000 developers \u2014 making this the largest Ionic conference to date!`,
          ),
          // the p's 16px bottom margin, then the h3 (margin-top 0, padding-top 16px)
          h(H3, null, 'Details'),
          // ion-list lines="none", padding-top 0 (about.scss)
          h(
            List,
            { lines: 'none', style: { paddingTop: 0 } },
            h(Item, { children: h(SelectRow, { label: 'Location', text: labelText, onPress: selectLocation }) }),
            h(Item, {
              onPress: () => {},
              accessibilityRole: 'button',
              accessibilityLabel: `Date ${date}`,
              hideChildren: true,
              children: h(View, { style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, color: theme.text }, 'Date')),
              // ion-text slot="end": margin-start 16px
              end: h(T, { size: 16, color: theme.text, style: { marginLeft: 16 } }, date),
            }),
          ),
          h(H3, null, 'Internet'),
          h(
            List,
            { lines: 'none', style: { paddingTop: 0 } },
            [
              ['Wifi network', `ica${yearOf(conferenceDate)}`],
              ['Password', 'makegoodthings'],
            ].map(([k, v]) =>
              h(Item, {
                key: k,
                // two ion-labels, flex 1 each; the second .ion-text-end
                children: [
                  h(View, { key: 'k', style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, color: theme.text }, k)),
                  h(View, { key: 'v', style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, color: theme.text, style: { textAlign: 'right' } }, v)),
                ],
              }),
            ),
          ),
        ),
      ),
      // the header inside the content, its toolbar `position: absolute` over the photo: transparent, white
      h(
        Header,
        { noBorder: true, overlay: true },
        h(Toolbar, {
          transparent: true,
          color: '#ffffff',
          start: h(MenuButtonView, { onPress: menu.open }),
          end: h(View, { ref: optionsRef, collapsable: false }, h(ToolbarIconButton, { icon: 'ellipsis-vertical', label: 'More options', onPress: presentPopover })),
        }),
      ),
    ),
  );
}
