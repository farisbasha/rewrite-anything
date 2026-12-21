// app.component.ts / app.component.html / app.routes.ts / tabs-page: the app shell. Reads the stored keys before the first
// screen, hides the status bar (StatusBar.hide() on start), follows the appearance (system, light, dark), keeps the
// login state for the menu, and lays the pages out in the window the original's WebView covers.
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';
import { Easing, Keyboard, StatusBar, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MenuContext, MenuOverlay } from './AppMenu';
import { navigationRef } from './nav';
import { openRwaRoute } from './rwaRoute';
import * as Preferences from './services/storage';
import { isLoggedIn, onUserEvent } from './services/user';
import { PALETTES, ThemeContext } from './theme';
import { ViewportContext, a11yHidden, h } from './ui/core';
import { OverlayProvider, OverlayWindow } from './ui/overlays';
import { TabBar } from './ui/tabs';
import AboutPage from './pages/About';
import AccountPage from './pages/Account';
import LoginPage from './pages/Login';
import MapPage from './pages/Map';
import SchedulePage from './pages/Schedule';
import SessionDetailPage from './pages/SessionDetail';
import SignupPage from './pages/Signup';
import SpeakerDetailPage from './pages/SpeakerDetail';
import SpeakerListPage from './pages/SpeakerList';
import SupportPage from './pages/Support';
import TutorialPage from './pages/Tutorial';

// utils/transition/md.transition.js: the entering page rises 40px and fades in (280ms, cubic-bezier(0.36,0.66,0.04,1));
// going back the leaving page falls 40px and fades out (200ms, cubic-bezier(0.47,0,0.745,0.715))
const mdTransition = {
  headerShown: false,
  gestureEnabled: false,
  cardOverlayEnabled: false,
  cardStyle: { backgroundColor: 'transparent' },
  transitionSpec: {
    open: { animation: 'timing', config: { duration: 280, easing: Easing.bezier(0.36, 0.66, 0.04, 1) } },
    close: { animation: 'timing', config: { duration: 200, easing: Easing.bezier(0.47, 0, 0.745, 0.715) } },
  },
  cardStyleInterpolator: ({ current }) => ({
    cardStyle: {
      opacity: current.progress.interpolate({ inputRange: [0, 1], outputRange: [0.01, 1] }),
      transform: [{ translateY: current.progress.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
    },
  }),
};

const Root = createStackNavigator();
const Tabs = createBottomTabNavigator();
const ScheduleStack = createStackNavigator();
const SpeakersStack = createStackNavigator();

const ScheduleTab = () =>
  h(
    ScheduleStack.Navigator,
    { screenOptions: mdTransition },
    h(ScheduleStack.Screen, { name: 'Schedule', component: SchedulePage }),
    h(ScheduleStack.Screen, { name: 'Session', component: SessionDetailPage }),
  );

const SpeakersTab = () =>
  h(
    SpeakersStack.Navigator,
    { screenOptions: mdTransition },
    h(SpeakersStack.Screen, { name: 'SpeakerList', component: SpeakerListPage }),
    h(SpeakersStack.Screen, { name: 'SpeakerSession', component: SessionDetailPage }),
    h(SpeakersStack.Screen, { name: 'SpeakerDetail', component: SpeakerDetailPage }),
  );

// ion-tabs: the tab bar at the bottom, a stack per tab; hardware back never switches tabs (each tab outlet only pops
// its own stack)
const TabsPage = () =>
  h(
    Tabs.Navigator,
    { backBehavior: 'none', tabBar: (props) => h(TabBar, props), screenOptions: { headerShown: false, animation: 'none' } },
    h(Tabs.Screen, { name: 'ScheduleTab', component: ScheduleTab }),
    h(Tabs.Screen, { name: 'SpeakersTab', component: SpeakersTab }),
    h(Tabs.Screen, { name: 'MapTab', component: MapPage }),
    h(Tabs.Screen, { name: 'AboutTab', component: AboutPage }),
  );

const RootNavigator = ({ initialRouteName }) =>
  h(
    Root.Navigator,
    { initialRouteName, screenOptions: mdTransition },
    h(Root.Screen, { name: 'Tutorial', component: TutorialPage }),
    h(Root.Screen, { name: 'App', component: TabsPage }),
    h(Root.Screen, { name: 'Login', component: LoginPage }),
    h(Root.Screen, { name: 'Signup', component: SignupPage }),
    h(Root.Screen, { name: 'Support', component: SupportPage }),
    h(Root.Screen, { name: 'Account', component: AccountPage }),
  );

const toAppearance = (value) => ['system', 'light', 'dark'].find((choice) => choice === value);

// The part of the IME above the navigation bar, 0 while it is hidden. RN's keyboardDidShow height is the IME inset minus
// the system bars' (ReactRootView checkForKeyboardEvents), so the IME's top is this plus the navigation bar's inset.
function useKeyboardHeight() {
  const [height, setHeight] = React.useState(0);
  React.useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(Math.max(0, e.endCoordinates?.height ?? 0)));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

function Shell() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const systemScheme = useColorScheme();
  const [appearance, setAppearanceState] = React.useState(() => toAppearance(Preferences.getCached('appearance')) ?? 'system');
  const dark = appearance === 'dark' || (appearance === 'system' && systemScheme === 'dark');
  const theme = dark ? PALETTES.dark : PALETTES.light;

  const setAppearance = (value) => {
    const a = toAppearance(value);
    if (!a) return;
    setAppearanceState(a);
    Preferences.set('appearance', a);
  };

  // checkLoginStatus / updateLoggedInStatus: the menu's account items change 300ms after the state does
  const [loggedIn, setLoggedIn] = React.useState(false);
  React.useEffect(() => {
    const update = (v) => setTimeout(() => setLoggedIn(v), 300);
    isLoggedIn().then(update);
    return onUserEvent((name) => update(name !== 'user:logout'));
  }, []);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [menuEnabled, setMenuEnabled] = React.useState(true);
  const menu = React.useMemo(
    () => ({
      isOpen: menuOpen,
      enabled: menuEnabled,
      open: () => menuEnabled && setMenuOpen(true),
      close: () => setMenuOpen(false),
      setEnabled: (v) => {
        setMenuEnabled(v);
        if (!v) setMenuOpen(false);
      },
    }),
    [menuOpen, menuEnabled],
  );
  const menuRef = React.useRef(menu);
  menuRef.current = menu;

  const [viewport, setViewport] = React.useState({ width: 411.43, height: 800 });
  const initialRouteName = Preferences.getCached('ion_did_tutorial') === 'true' ? 'App' : 'Tutorial';
  const navTheme = { ...DefaultTheme, dark, colors: { ...DefaultTheme.colors, background: theme.background, card: theme.background } };

  return h(
    ThemeContext.Provider,
    { value: theme },
    h(
      ViewportContext.Provider,
      { value: viewport },
      h(
        MenuContext.Provider,
        { value: menu },
        // StatusBar.hide() (app.component.ts initializeApp). The original's window is not edge-to-edge (Capacitor 8.7.1
        // sets no edge-to-edge on API 34) and keeps the default cutout mode, so with the status bar hidden its page starts
        // below the display cutout and ends above the navigation bar, and the system draws the cutout band black. An Expo
        // app is edge-to-edge, so the root pads both insets (the cutout's once the status bar is hidden). Below the page,
        // behind the gesture navigation bar, the original's window shows its theme's window background: AppTheme.NoActionBar
        // extends Theme.AppCompat.DayNight.NoActionBar (android/app/src/main/res/values/styles.xml), whose
        // android:colorBackground is AppCompat's background_material_light (@color/material_grey_50, #fafafa) or, in night
        // mode, background_material_dark (@color/material_grey_850, #303030). DayNight follows the system's night mode, not
        // the app's in-page appearance choice (that one is a CSS class in the WebView). See MAPPING.md, system bars.
        h(StatusBar, { hidden: true }),
        h(
          View,
          { style: { flex: 1, backgroundColor: '#000000', paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right } },
          h(
            View,
            {
              // the WebView, named by the document <title> (src/index.html)
              accessibilityLabel: 'Ionic Conference App',
              style: { flex: 1, backgroundColor: theme.background, overflow: 'hidden' },
              onLayout: (e) => setViewport({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height }),
            },
            h(OverlayProvider, {
              area: { top: insets.top, left: insets.left, right: insets.right, bottom: insets.bottom },
              renderApp: (blocking) => [
                h(
                  View,
                  { key: 'app', style: { flex: 1 }, ...a11yHidden(blocking || menuOpen) },
                  h(
                    NavigationContainer,
                    { ref: navigationRef, theme: navTheme, onReady: () => openRwaRoute(menuRef) },
                    h(RootNavigator, { initialRouteName }),
                  ),
                ),
                // the open menu in its own window, like an overlay (ui/overlays.js OverlayWindow)
                menuOpen
                  ? h(OverlayWindow, { key: 'menu', area: { top: insets.top, left: insets.left, right: insets.right, bottom: insets.bottom }, onRequestClose: menu.close }, h(MenuOverlay, { loggedIn, appearance, setAppearance }))
                  : null,
              ],
            }),
          ),
          // With the IME shown the WebView ends at its top: Capacitor pads the decor view by the IME inset
          // (SystemBars.java initWindowInsetsListener, `keyboardVisible ? imeInsets.bottom : ...`).
          h(View, { style: { height: insets.bottom + keyboardHeight, backgroundColor: systemScheme === 'dark' ? '#303030' : '#fafafa' } }),
        ),
      ),
    ),
  );
}

export default function App() {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    // the stored keys before the first screen (the seed writes hasLoggedIn and username)
    Preferences.preload()
      .catch(() => {})
      .then(() => setReady(true));
  }, []);
  if (!ready) return h(View, { style: { flex: 1, backgroundColor: '#000000' } });
  return h(GestureHandlerRootView, { style: { flex: 1 } }, h(SafeAreaProvider, null, h(Shell)));
}
