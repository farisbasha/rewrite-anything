// SettingsActivity + SettingsFragment (xml/preferences_layout.xml): a PreferenceFragment with one CheckBoxPreference, drawn by the
// platform's preference_material.xml (API 34): paddingStart/End 16 dp, the text block 16 dp from the top and bottom, title 16 sp
// (textAppearanceListItem) in textColorPrimary, summary 14 sp in textColorSecondary, the CheckBox (abc_btn_check_material, 32 dp)
// in the widget frame at the end, centred vertically; a list divider (colorForeground at 12 %) below the row.
import 'package:flutter/material.dart';

import '../defects.dart';
import '../linear.dart';
import '../main.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../view_text.dart';
import '../widgets.dart';
import '../drawables.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  @override
  void initState() {
    super.initState();
    Platform.softInput(false);
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = Palette(store.dark);
    final on = store.dark;
    return ColoredBox(
      // SettingsActivity sets its theme before setContentView: the window follows the app's setting
      color: p.background,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AppToolbar(
            title: 'Minimal',
            // the light theme's toolbar title appearance is ToolbarTitleTextAppearanceLight (white)
            titleColor: p.dark ? p.textPrimary : Palette.white,
            nav: 'abc_ic_ab_back_mtrl_am_alpha',
            navTint: Palette.white,
            onNav: () => Navigator.of(context).maybePop(),
          ),
          Tap(
            onTap: () => store.setDark(!on),
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: dp(16)),
              child: Linear(
                vertical: false,
                cross: G.center,
                children: [
                  LP(
                    width: const Px(0),
                    weight: 1,
                    child: Padding(
                      padding: EdgeInsets.symmetric(vertical: dp(16)),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          ViewText('Night Mode', sizeSp: 16, color: p.textPrimary),
                          ViewText(
                            on != Defect.on('d9-summary') ? 'Night mode is on' : 'Night mode is off',
                            sizeSp: 14,
                            color: p.textSecondary,
                          ),
                        ],
                      ),
                    ),
                  ),
                  SizedBox.square(
                    dimension: dp(32),
                    child: DrawableBox(
                      on ? 'abc_btn_check_to_on_mtrl_015' : 'abc_btn_check_to_on_mtrl_000',
                      tint: on ? p.accent : p.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
          SizedBox(
            height: dp(1),
            child: ColoredBox(color: p.divider),
          ),
        ],
      ),
    );
  }
}
