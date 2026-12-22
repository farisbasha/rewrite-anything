// The original's native theme is Theme.AppCompat.Light.NoActionBar in both appearances (android/app/src/main/res/values/
// styles.xml at the pinned commit, no values-night, no colorAccent), so native widgets such as the text cursor take
// AppCompat's light accent (@color/accent_material_light) also when the app draws itself dark. Expo's AppTheme follows the
// system (DayNight): in dark mode the cursor takes accent_material_dark. Pin the original's accent (system-bars.06).
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

module.exports = function withLightWidgetAccent(config) {
  return withAndroidStyles(config, (c) => {
    for (const name of ['colorAccent', 'colorControlActivated']) {
      c.modResults = AndroidConfig.Styles.assignStylesValue(c.modResults, {
        add: true,
        name,
        value: '@color/accent_material_light',
        parent: AndroidConfig.Styles.getAppThemeGroup(),
      });
    }
    return c;
  });
};
