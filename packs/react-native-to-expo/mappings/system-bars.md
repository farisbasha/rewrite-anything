---
when: phase=port|fix, mode=app
level: should
check: review
evidence: React Native sources (v0.63.4 ReactAndroid/.../uimanager/DisplayMetricsHolder.java, v0.88.2 .../modules/deviceinfo/DeviceInfoModule.kt, v0.88.2 Libraries/Components/StatusBar/StatusBar.js), AOSP android14-release core/res/res/values/themes_material.xml and colors.xml, all opened; examples/coronika-expo/src/utils/SystemBarsView.jsx
---
# A window between the bars to an edge-to-edge window

An old app that targets SDK 29 to 34 gets a window between the status bar and the navigation bar. An Expo SDK 58 app is
always edge-to-edge on Android: its window covers the whole screen, under both bars. Put the old window back once, at the root.

| id | bare React Native (targetSdk below 35) | Expo SDK 58 | Why |
|---|---|---|---|
| system-bars.01 | content starts below the status bar; `SafeAreaView` from `react-native` around screens | one root `View` padded by `useSafeAreaInsets().top` inside a `SafeAreaProvider`; `SafeAreaView` becomes a plain `View` | RN's `SafeAreaView` is a plain `View` on Android, so the old screens never padded; padding per screen would pad twice. |
| system-bars.02 | the navigation bar under the window: nothing drawn there (Theme.Material's `navigationBarColor` is `@color/navigation_bar_default`, `#00808080`, transparent), light handle (`windowLightNavigationBar` false) | a `View` of `insets.bottom` height in black at the bottom of the root, and `NavigationBar.setStyle('dark')` (`expo-navigation-bar`, plugin `enforceContrast: false`) | Without it the port draws its own screen colour under the handle and the bottom strip of every screen differs. |
| system-bars.03 | `Dimensions.get('window').height` = the app's resource metrics (`DisplayMetricsHolder` 0.63), which leave out the status bar and the navigation bar | subtract both insets (`initialWindowMetrics.insets.top + bottom`) wherever the app stores or sizes from the window height | **Calibrated** on coronika: the 55 vh location sheet stood 26.7 dp taller on the port with only the bottom inset subtracted = 0.55 x the 48.76 dp status bar (run 50299041965). 0.88 reports the whole edge-to-edge window (`DeviceInfoModule` subtracts the bars only when not edge-to-edge). |
| system-bars.04 | `<StatusBar backgroundColor={c}>` per screen | keep `barStyle`; draw the colour under the bar yourself: the root's top inset strip takes the colour of the last mounted screen that set one, the rule of React Native's `StatusBar` stack (`pushStackEntry` / `replaceStackEntry` / `popStackEntry` in `StatusBar.js`); coronika: `src/utils/statusBarBackdrop.js`, drawn by `SystemBarsView` | The prop does nothing edge-to-edge, so without this the strip shows the window colour (coronika's teal) on every screen. **Calibrated** on coronika: the proof's pixel_6 status-bar mask is 48 dp (126 px) and the bar is 48.76 dp (128 px), so two rows of the strip are compared; they were the only difference left on `day-empty` (ink 91.69 % in run 50992521180, 100 % with this rule in run 51001588040) and cost about 2160 px of ink on every screen. |
| system-bars.05 | `keyboardDidShow` only for a keyboard taller than 60 dp (`ReactRootView` 0.63, `mMinKeyboardHeightDetected`) | 0.88 reports the IME's inset, also the bar a hardware keyboard shows | Known difference: with the emulator's hardware keyboard, coronika's modals with `KeyboardAvoidingView` rise by the navigation bar's 24 dp on the port and stay on the original (run 50299041965). Not emulated. |
