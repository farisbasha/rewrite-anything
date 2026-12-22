import React, { useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentBackdrop, subscribeBackdrop } from './statusBarBackdrop';

// The original targets SDK 29 and is not edge-to-edge: Android lays its window out between the status bar and the
// navigation bar, and nothing is drawn under the navigation bar (Theme.Material's navigationBarColor is transparent,
// #00808080, so the bar shows black), with a light handle. An Expo app is always edge-to-edge on Android, so the port pads
// the top once by the status-bar inset and draws the navigation-bar inset itself in black (system-bars.01, .02; the light
// handle is set in index.js). RN's SafeAreaView, used by the original, is a plain View on Android and adds nothing.
const NAVIGATION_BAR_COLOR = '#000000';

const SystemBarsView = ({ children, style }) => {
  const insets = useSafeAreaInsets();
  // the colour the screens gave <StatusBar backgroundColor> (statusBarBackdrop.js); none = the window colour, as before
  const statusBarColor = useSyncExternalStore(subscribeBackdrop, currentBackdrop);

  return (
    <View style={[{ flex: 1 }, style]}>
      <View style={{ backgroundColor: statusBarColor, height: insets.top }} />
      <View style={{ flex: 1 }}>{children}</View>
      <View style={{ backgroundColor: NAVIGATION_BAR_COLOR, height: insets.bottom }} />
    </View>
  );
};

export default SystemBarsView;
