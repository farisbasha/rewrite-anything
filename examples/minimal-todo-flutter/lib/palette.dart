import 'package:flutter/widgets.dart';

/// Colours of the original's themes, from their definitions (styles.xml, colors.xml, the platform and AppCompat 23.1 resources);
/// no value is read from a capture.
///   CustomStyle.LightTheme / DarkTheme: colorPrimary #3F51B5, colorPrimaryDark #303F9F, colorAccent #03A9F4 (light) or amber
///   #FFC107 (dark), android:colorForeground grey600 #757575, colorSwitchThumbNormal grey300 #E0E0E0;
///   platform Material: primary / secondary text = colorForeground at 0.87 / 0.60 (light) and 1 / 0.7 (dark), colorBackground grey_50
///   #FAFAFA (light) / grey_850 #303030 (dark), dividers colorForeground at 12 %.
class Palette {
  const Palette(this.dark);
  final bool dark;

  static const primary = Color(0xFF3F51B5);
  static const primaryDark = Color(0xFF303F9F);
  static const foreground = Color(0xFF757575);
  static const secondaryText = Color(0xFF727272); // colors.xml secondary_text
  static const primaryLightest = Color(0xFFF0F1F9); // colors.xml primary_lightest
  static const dkGray = Color(0xFF444444); // android.graphics.Color.DKGRAY (MainFragment, dark rows)
  static const grey300 = Color(0xFFE0E0E0);
  static const white = Color(0xFFFFFFFF);

  /// Activities whose window keeps the manifest's dark theme (CustomStyle.DarkTheme): the fragment's setTheme comes too late.
  static const manifest = Palette(true);

  Color get accent => dark ? const Color(0xFFFFC107) : const Color(0xFF03A9F4);
  Color get background => dark ? const Color(0xFF303030) : const Color(0xFFFAFAFA);
  Color get textPrimary => foreground.withValues(alpha: dark ? 1 : 0.87);
  Color get textSecondary => foreground.withValues(alpha: dark ? 0.7 : 0.60);
  Color get divider => foreground.withValues(alpha: 0.12);

  /// A TextView with no textColor: textAppearanceSmall = AppCompat textColorSecondary (secondary_text_default_material_*).
  Color get viewDefaultText => dark ? const Color(0xB3FFFFFF) : const Color(0x8A000000);
}
