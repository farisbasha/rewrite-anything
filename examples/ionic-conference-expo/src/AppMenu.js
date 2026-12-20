// The side menu of app.component.html / app.component.scss / app.component.ts: an overlay ion-menu (md: 304px wide,
// menu.md.css --width; the 0.25 backdrop of utils/menu-controller/animations/overlay.js; the overlay shadow) with the
// conference pages, the account pages (logged in or out), the appearance radio group and the tutorial.
import React from 'react';
import { BackHandler, Pressable, ScrollView, View } from 'react-native';
import { defect } from './rwaDefect';
import { currentUrl, navigateByUrl, navigationRef } from './nav';
import * as Preferences from './services/storage';
import { logout } from './services/user';
import { useTheme } from './theme';
import { Icon, SHADOW, T, h, cssBorder } from './ui/core';
import { RadioIosRow } from './ui/forms';
import { Item } from './ui/list';

export const MenuContext = React.createContext({ open: () => {}, close: () => {}, isOpen: false, enabled: true, setEnabled: () => {} });
export const useMenu = () => React.useContext(MenuContext);

export const appPages = [
  { title: 'Schedule', url: '/app/tabs/schedule', icon: 'calendar' },
  { title: 'Speakers', url: '/app/tabs/speakers', icon: 'people' },
  { title: 'Map', url: '/app/tabs/map', icon: 'map' },
  { title: 'About', url: '/app/tabs/about', icon: 'information-circle' },
];

const appearances = [
  { value: 'system', label: 'System', icon: 'contrast-outline' },
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
];

/** routerLinkActive="selected" with the default (non-exact) options: the link's url is a prefix of the current url. */
const isActive = (url, current) => current === url || current.startsWith(`${url}/`);

const useCurrentUrl = () => {
  const [url, setUrl] = React.useState(currentUrl());
  React.useEffect(() => navigationRef.addListener('state', () => setUrl(currentUrl())), []);
  return url;
};

/** ion-menu.md ion-list: padding 20px 0, a 1px bottom border in --ion-background-color-step-150 except the last list. */
const MenuList = ({ last, children }) => {
  const theme = useTheme();
  return h(
    View,
    {
      style: [
        { paddingVertical: 20, backgroundColor: theme.itemBackground },
        last ? null : { borderBottomWidth: cssBorder(1), borderBottomColor: theme.rule },
      ],
    },
    children,
  );
};

/** ion-menu.md ion-list-header: padding 0 18px, min(0.875rem, 32px), weight 450, letter-spacing 0.1em, uppercase,
 * --ion-text-color-step-350; min-height 45px (list-header.md.css), 40px in the appearance list. Weight 450 has no face of
 * its own in Android's font list (fonts.xml names Roboto at 100..900 steps); the CSS font-matching rule for a weight
 * between 400 and 500 tries the heavier weights up to 500 first, so 500. */
const MenuHeader = ({ children, minHeight = 45 }) => {
  const theme = useTheme();
  return h(
    View,
    // the header's text sits straight in .list-header-inner (flex 1, min-height inherit); Chrome reports that box under the
    // text's name (the innermost element holding only text), so the text fills it, centred
    { style: { minHeight, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'stretch' } },
    h(T, { size: 14, weight: 500, color: theme.menuMuted, style: { flex: 1, letterSpacing: 1.4, textTransform: 'uppercase' } }, children),
  );
};

/** ion-menu.md ion-item: --padding-start 18px, margin-right 10px, radius 0 50px 50px 0, weight 500; `.selected`: colour
 * primary, background rgb(primary, 0.14), the icon primary; other icons --ion-text-color-step-350 (#5f6368). The start
 * icon is 1.5em (24px) with margin 12px 32px 12px 0 (item.md.css). */
const MenuItem = ({ icon, title, selected, onPress }) => {
  const theme = useTheme();
  return h(Item, {
    onPress,
    lines: 'none',
    paddingStart: 18,
    marginRight: 10,
    borderRadius: 50,
    background: selected ? theme.primaryRgba(0.14) : theme.itemBackground,
    accessibilityRole: 'link',
    accessibilityLabel: title,
    hideChildren: true,
    start: h(Icon, { name: icon, size: 24, color: selected ? theme.primary : theme.menuMuted, style: { marginVertical: 12, marginRight: 32 } }),
    children: h(View, { style: { flex: 1, marginVertical: 10 } }, h(T, { size: 16, weight: 500, color: selected ? theme.primary : theme.text }, title)),
  });
};

export function SideMenu({ loggedIn, appearance, setAppearance }) {
  const theme = useTheme();
  const menu = useMenu();
  const url = useCurrentUrl();

  const go = (to) => {
    menu.close();
    navigateByUrl(to, { direction: 'root' });
  };

  const openTutorial = async () => {
    menu.close();
    const value = await Preferences.get('ion_did_tutorial');
    await Preferences.set('ion_did_tutorial', 'false');
    // The Support page can ask to stay, so keep the menu and put the tutorial state back if the tutorial does not open.
    if (await navigateByUrl('/tutorial')) {
      menu.setEnabled(false);
    } else if (value === null) {
      await Preferences.remove('ion_did_tutorial');
    } else {
      await Preferences.set('ion_did_tutorial', value);
    }
  };

  const doLogout = () => {
    menu.close();
    logout().then(() => navigateByUrl('/app/tabs/schedule'));
  };

  // d06-menu-selected: Speakers highlighted instead of Schedule
  const selectedFor = (pageUrl) => {
    if (defect('d06-menu-selected')) {
      if (pageUrl === '/app/tabs/speakers') return isActive('/app/tabs/schedule', url);
      if (pageUrl === '/app/tabs/schedule') return isActive('/app/tabs/speakers', url);
    }
    return isActive(pageUrl, url);
  };

  const accountItem = h(MenuItem, { key: 'account', icon: 'person', title: 'Account', selected: isActive('/account', url), onPress: () => go('/account') });
  const supportItem = h(MenuItem, { key: 'support', icon: 'help', title: 'Support', selected: isActive('/support', url), onPress: () => go('/support') });
  const loggedInItems = defect('d07-menu-order') ? [supportItem, accountItem] : [accountItem, supportItem];

  return h(
    ScrollView,
    {
      style: { flex: 1, backgroundColor: theme.itemBackground },
      // ion-menu ion-content: --padding-top 20px, --padding-bottom 20px (app.component.scss)
      contentContainerStyle: { paddingTop: 20, paddingBottom: 20 },
    },
    h(
      MenuList,
      null,
      h(MenuHeader, null, 'Conference'),
      appPages.map((p) => h(MenuItem, { key: p.url, icon: `${p.icon}-outline`, title: p.title, selected: selectedFor(p.url), onPress: () => go(p.url) })),
    ),
    h(
      MenuList,
      null,
      h(MenuHeader, null, 'Account'),
      loggedIn
        ? [...loggedInItems, h(MenuItem, { key: 'logout', icon: 'log-out', title: 'Logout', selected: false, onPress: doLogout })]
        : [
            h(MenuItem, { key: 'login', icon: 'log-in', title: 'Login', selected: isActive('/login', url), onPress: () => go('/login') }),
            supportItem,
            h(MenuItem, { key: 'signup', icon: 'person-add', title: 'Signup', selected: isActive('/signup', url), onPress: () => go('/signup') }),
          ],
    ),
    h(
      MenuList,
      null,
      h(MenuHeader, { minHeight: 40 }, 'Appearance'),
      h(
        View,
        // aria-labelledby="appearance-header": named by the header's rendered text, text-transform included
        { accessibilityRole: 'radiogroup', accessibilityLabel: 'APPEARANCE', collapsable: false },
        appearances.map((choice) =>
          h(Item, {
            key: choice.value,
            lines: 'none',
            paddingStart: 18,
            marginRight: 10,
            borderRadius: 50,
            // app.component.scss: ion-menu.md ion-list.appearance-list ion-item --min-height 43px, its icon margin 0
            minHeight: 43,
            start: h(Icon, { name: choice.icon, size: 24, color: theme.menuMuted, style: { marginRight: 32 } }),
            children: h(RadioIosRow, {
              label: choice.label,
              weight: 500,
              checked: appearance === choice.value,
              onPress: () => setAppearance(choice.value),
            }),
          }),
        ),
      ),
    ),
    h(
      MenuList,
      { last: true },
      h(MenuHeader, null, 'Tutorial'),
      h(MenuItem, { icon: 'hammer', title: 'Show Tutorial', selected: false, onPress: openTutorial }),
    ),
  );
}

/** The open menu over the page: backdrop (black, opacity 0.25, a tap closes) and the 304px panel with its shadow. */
export function MenuOverlay(props) {
  const menu = useMenu();
  React.useEffect(() => {
    if (!menu.isOpen) return undefined;
    // the menu's hardware back handler closes it
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      menu.close();
      return true;
    });
    return () => sub.remove();
  }, [menu.isOpen]);
  if (!menu.isOpen) return null;
  return h(
    View,
    // the ion-menu host: role="navigation", aria-label "menu" by default (menu.js render), the size of the app
    { accessibilityLabel: 'menu', collapsable: false, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } },
    h(Pressable, {
      onPress: menu.close,
      accessible: false,
      importantForAccessibility: 'no',
      style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.25)' },
    }),
    h(View, { style: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 304, boxShadow: SHADOW.menu } }, h(SideMenu, props)),
  );
}
