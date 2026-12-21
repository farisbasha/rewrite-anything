// AboutActivity + AboutFragment (fragment_about.xml): a vertical LinearLayout, gravity center|top: the launcher icon (100 dp,
// marginTop 50 dp, centerCrop), app_name 24 sp, the version (textAppearanceSmall 14 sp, marginTop 4 dp), "Made by Avjinder" 20 sp
// (marginTop 16 dp), "You can contact me at" 16 sp and the e-mail address 16 sp (autoLink: the link colour is colorAccent), each
// marginTop 4 dp. TextViews without a textColor use textAppearanceSmall's textColorSecondary.
import 'package:flutter/material.dart';

import '../drawables.dart';
import '../linear.dart';
import '../main.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../view_text.dart';
import '../widgets.dart';

class AboutScreen extends StatefulWidget {
  const AboutScreen({super.key});

  @override
  State<AboutScreen> createState() => _AboutScreenState();
}

class _AboutScreenState extends State<AboutScreen> {
  @override
  void initState() {
    super.initState();
    Platform.softInput(false);
  }

  @override
  Widget build(BuildContext context) {
    final p = Palette(StoreScope.of(context).dark);
    final c = p.viewDefaultText;
    Widget text(String t, double sp, double top, {Color? color, bool match = true, bool link = false}) => LP(
      width: match ? match_ : wrap,
      margin: EdgeInsets.only(top: dp(top)),
      child: ViewText(t, sizeSp: sp, color: color ?? c, hGravity: HGravity.center, matchWidth: match, underline: link),
    );
    return ColoredBox(
      color: p.background,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AppToolbar(
            title: 'Minimal',
            titleColor: p.dark ? p.textPrimary : Palette.white,
            nav: 'abc_ic_ab_back_mtrl_am_alpha',
            navTint: Palette.white,
            onNav: () => Navigator.of(context).maybePop(),
          ),
          Expanded(
            child: Linear(
              vertical: true,
              cross: G.center,
              children: [
                LP(
                  width: Px(pxSize(100)),
                  height: Px(pxSize(100)),
                  margin: EdgeInsets.only(top: dp(50)),
                  child: const DrawableBox('ic_launcher', stretch: true),
                ),
                text('Minimal', 24, 0),
                text('Version: 0.1', 14, 4),
                text('Made by Avjinder', 20, 16),
                text('You can contact me at', 16, 4),
                text('avisekhon2@gmail.com', 16, 4, color: p.accent, match: false, link: true),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

const match_ = match;
