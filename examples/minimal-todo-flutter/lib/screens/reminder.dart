// ReminderActivity + ReminderFragment (fragment_reminder.xml): a RelativeLayout with the toolbar, the to-do text (150 dp, colorPrimary,
// 20 sp white, gravity center|start, paddingLeft 16 dp), a horizontal LinearLayout below it (paddingTop 24 dp, baselineAligned) with
// "Snooze" (weight 1.5, marginLeft 16 dp, marginRight 2 dp, drawableLeft ic_snooze, drawablePadding 8 dp, padding 8 dp, 16 sp) and a
// MaterialSpinner 1.1.0 (weight 1.5, marginLeft 2 dp, marginRight 16 dp), and the Remove Button at the bottom (match_parent,
// button_pressed_background in colorPrimary, white, Widget.AppCompat.Button: 14 sp sans-serif-medium all caps, minHeight 48 dp).
import 'package:flutter/material.dart';

import '../defects.dart';
import '../drawables.dart';
import '../linear.dart';
import '../main.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../view_text.dart';
import '../widgets.dart';

class ReminderScreen extends StatefulWidget {
  const ReminderScreen({super.key, required this.id});
  final String id;

  @override
  State<ReminderScreen> createState() => _ReminderScreenState();
}

class _ReminderScreenState extends State<ReminderScreen> {
  @override
  void initState() {
    super.initState();
    Platform.softInput(false);
  }

  @override
  Widget build(BuildContext context) {
    final store = StoreScope.of(context);
    final p = Palette(store.dark);
    const m = Palette.manifest;
    final item = store.items.where((e) => e.id == widget.id).firstOrNull;
    if (item == null) return ColoredBox(color: m.background);
    return ColoredBox(
      // the window keeps the manifest's dark theme; the fragment's setTheme only reaches views made after it
      color: m.background,
      child: Stack(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // the toolbar's title view is made by setSupportActionBar after the fragment's setTheme
              AppToolbar(title: 'Minimal', titleColor: p.textPrimary),
              SizedBox(
                height: dp(150),
                child: ColoredBox(
                  color: Palette.primary,
                  child: ViewText(
                    item.text,
                    sizeSp: 20,
                    color: Palette.white,
                    vGravity: VGravity.center,
                    pad: const EdgeInsets.only(left: 16),
                    matchWidth: true,
                    heightDp: 150,
                  ),
                ),
              ),
              Padding(
                padding: EdgeInsets.only(top: dp(24)),
                child: Linear(
                  vertical: false,
                  children: [
                    LP(
                      width: const Px(0),
                      weight: 1.5,
                      margin: EdgeInsets.only(left: dp(16), right: dp(2)),
                      child: _Snooze(dark: p.dark),
                    ),
                    LP(
                      width: const Px(0),
                      weight: 1.5,
                      margin: EdgeInsets.only(left: dp(2), right: dp(16)),
                      child: const MaterialSpinner(selected: '10 Minutes'),
                    ),
                  ],
                ),
              ),
            ],
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Tap(
              label: 'REMOVE',
              onTap: () {
                store.remove(item.id);
                Navigator.of(context).maybePop();
              },
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: dp(48)),
                child: ColoredBox(
                  color: Defect.on('d10-remove-colour') ? p.accent : Palette.primary,
                  child: FloorCenter(
                    child: ViewText(
                      'Remove',
                      sizeSp: 14,
                      color: Palette.white,
                      face: Face.medium,
                      allCaps: true,
                      semanticsLabel: null,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// The Snooze TextView: padding 8 dp; the compound drawable (24 dp) at the left, centred on the content height; the text 8 dp
/// (drawablePadding) after it, at the top (gravity start). Its baseline is the text's.
class _Snooze extends StatelessWidget {
  const _Snooze({required this.dark});
  final bool dark;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    label: 'Snooze',
    child: ExcludeSemantics(
      child: Padding(
        padding: EdgeInsets.all(dp(8)),
        child: Linear(
          vertical: false,
          baselineAligned: false,
          children: [
            LP(
              gravity: G.center,
              child: SizedBox.square(
                dimension: dp(24),
                child: DrawableBox(dark ? 'ic_snooze_white_24dp' : 'ic_snooze_black_24dp'),
              ),
            ),
            LP(
              width: const Px(0),
              weight: 1,
              margin: EdgeInsets.only(left: dp(8)),
              child: ViewText(
                'Snooze',
                sizeSp: 16,
                color: dark ? Palette.white : Palette.secondaryText,
                semanticsLabel: null,
                matchWidth: true,
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

/// MaterialSpinner 1.1.0 (ganfra/material-spinner, Apache-2.0): paddings top 4 + 12 + 8 dp (floating label), bottom 8 + 4 dp
/// (underline); the selected item (spinner_text_view.xml: 16 sp, secondary_text) at the top padding, with the spinner background's
/// paddingEnd 48 dp; a 1 dp line over the full width 8 dp below the content; a 12 x 6 dp arrow whose right edge is 8 dp from the
/// end and whose top is 8 dp below the top padding. baseColor = colorControlNormal of the inflation (dark) theme: textColorSecondary,
/// colorForeground at 0.7.
/// MaterialSpinner's own pixel values: its spacings are `getDimensionPixelSize` each (4 + 12 + 8 dp = 11 + 32 + 21 px at 420 dpi,
/// one more than 24 dp), its line and arrow `dpToPx` (Math.round): the line 1 px -> 3 px thick, the arrow 12 dp wide, half as high.
int _px(double dp) => (dp * dpr).round();
int get _padTop => pxSize(4) + pxSize(12) + pxSize(8);
int get _line => _px(1); // ms_thickness defaults to 1, passed through dpToPx

class MaterialSpinner extends StatelessWidget {
  const MaterialSpinner({super.key, required this.selected});
  final String selected;

  @override
  Widget build(BuildContext context) {
    final line = Palette.manifest.textSecondary;
    return Stack(
      children: [
        Padding(
          padding: EdgeInsets.only(top: lg(_padTop)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              // the selected item's view is laid out inside the spinner's padding (spinner_background_material paddingEnd 48 dp)
              Padding(
                padding: EdgeInsets.only(right: dp(48)),
                child: ViewText(selected, sizeSp: 16, color: Palette.secondaryText, matchWidth: true),
              ),
              SizedBox(height: lg(pxSize(8)) /* underline_top_spacing */),
              SizedBox(
                height: lg(_line),
                child: ColoredBox(color: line),
              ),
              SizedBox(height: lg(pxSize(8) + pxSize(4) - pxSize(8) - _line) /* the rest of the bottom padding */),
            ],
          ),
        ),
        Positioned(
          top: lg(_padTop + _px(8)),
          right: lg(pxSize(8)),
          width: lg(_px(12)),
          height: lg(_px(12) ~/ 2),
          child: CustomPaint(painter: _Arrow(line)),
        ),
      ],
    );
  }
}

class _Arrow extends CustomPainter {
  _Arrow(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size s) {
    canvas.drawPath(
      Path()
        ..moveTo(0, 0)
        ..lineTo(s.width, 0)
        ..lineTo(s.width / 2, s.height)
        ..close(),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_Arrow old) => old.color != color;
}
