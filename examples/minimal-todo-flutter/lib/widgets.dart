// Widgets of the original's screens that more than one screen uses: AppCompat 23.1 Toolbar, the design 23.1 FloatingActionButton,
// TextDrawable's letter circle. Sizes come from the libraries' resources (abc_*, design_*) and the platform's; every one is named.
import 'package:flutter/material.dart';

import 'drawables.dart';
import 'linear.dart';
import 'platform.dart';
import 'px.dart';
import 'shadow.dart';
import 'view_text.dart';

/// A View that is clickable: the whole box is the touch target and the accessibility node, nothing is widened to 48 dp.
class Tap extends StatelessWidget {
  const Tap({super.key, this.label, required this.onTap, required this.child, this.button = true});
  final String? label;
  final VoidCallback? onTap;
  final Widget child;
  final bool button;

  @override
  Widget build(BuildContext context) {
    final g = GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: child);
    if (label == null) return g;
    return Semantics(
      container: true,
      button: button,
      label: label,
      onTap: onTap,
      child: ExcludeSemantics(child: g),
    );
  }
}

/// AppCompat 23.1 Toolbar (Toolbar.java, abc_* resources): height ?actionBarSize 56 dp; the navigation ImageButton is minWidth 56 dp
/// with its icon centred; the title (TextAppearance.Widget.AppCompat.Toolbar.Title: 20 sp, sans-serif-medium) starts at
/// max(contentInsetStart 16 dp, navigation width + titleMarginStart 4 dp) and is centred vertically (integer division); the
/// overflow button (Widget.AppCompat.ActionButton.Overflow: minWidth 36 dp, padding 6 / 10 dp, minHeight 48 dp) sits at the end,
/// centred vertically.
class AppToolbar extends StatelessWidget {
  const AppToolbar({
    super.key,
    this.title,
    this.titleColor = Colors.white,
    this.nav,
    this.navTint,
    this.onNav,
    this.overflow,
    this.overflowTint,
    this.onOverflow,
    this.background = const Color(0xFF3F51B5),
  });
  final String? title;
  final Color titleColor, background;
  final String? nav, overflow;
  final Color? navTint, overflowTint;
  final VoidCallback? onNav, onOverflow;

  @override
  Widget build(BuildContext context) {
    final h = dp(56);
    final navW = nav == null ? 0 : pxSize(56);
    final titleStart = lg(nav == null ? pxSize(16) : (navW + pxSize(4)).clamp(pxSize(16), 1 << 20));
    return SizedBox(
      height: h,
      child: ColoredBox(
        color: background,
        child: Stack(
          children: [
            if (nav != null)
              Positioned(
                left: 0,
                top: 0,
                width: lg(navW),
                height: h,
                child: Tap(
                  label: 'Navigate up',
                  onTap: onNav,
                  child: DrawableBox(nav!, tint: navTint),
                ),
              ),
            if (title != null)
              Positioned(
                left: titleStart,
                top: 0,
                height: h,
                child: FloorCenter(
                  horizontal: false,
                  child: ViewText(title!, sizeSp: 20, color: titleColor, face: Face.medium),
                ),
              ),
            if (overflow != null)
              Positioned(
                right: 0,
                top: 0,
                height: h,
                child: FloorCenter(
                  horizontal: false,
                  child: Tap(
                    label: 'More options',
                    onTap: onOverflow,
                    child: SizedBox(
                      height: dp(48),
                      child: Padding(
                        padding: EdgeInsets.only(left: dp(6), right: dp(10)),
                        child: SizedBox(
                          width: dp(24),
                          child: DrawableBox(overflow!, tint: overflowTint),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// design 23.1 FloatingActionButton, normal size: 56 dp, elevation 6 dp (design_fab_elevation), backgroundTint = colorAccent of the
/// theme it was inflated with, the icon FIT_CENTER in a 24 dp content box. A Material surface: Flutter draws the elevation shadow.
class Fab extends StatelessWidget {
  const Fab({super.key, required this.icon, required this.color, required this.onTap, this.shadow = true});
  final String icon;
  final bool shadow;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: dp(56),
    // the shadow is Android's (point light, shadow.dart), not Material's directional one
    child: ElevationShadow(
      elevationDp: shadow ? 6 : 0,
      circle: true,
      child: Material(
        color: color,
        shape: const CircleBorder(),
        // the image is FIT_CENTER in the content box: padding (size - (int) design_fab_content_size 24 dp) / 2, so an 18 dp icon is
        // scaled up to 24 dp (FloatingActionButton.mContentPadding)
        child: Tap(
          onTap: onTap,
          child: FitCenterImage(icon, padPx: (pxSize(56) - (24 * dpr).truncate()) ~/ 2, wrapHeight: false),
        ),
      ),
    ),
  );
}

/// TextDrawable.buildRound (amulyakhare/TextDrawable, MIT): an anti-aliased oval of the item's colour and its first letter, upper
/// case, white, Typeface.DEFAULT, size min(w, h) / 2 (int division), drawn with Canvas.drawText at x = w / 2 (int), baseline
/// h / 2 - (descent + ascent) / 2, Paint.Align.CENTER. Advances and metrics of that paint come from Android (measureRun).
class LetterCircle extends StatefulWidget {
  const LetterCircle({super.key, required this.letter, required this.color});
  final String letter;
  final Color color;

  @override
  State<LetterCircle> createState() => _LetterCircleState();
}

class _LetterCircleState extends State<LetterCircle> {
  static final _runs = <String, (double, List<double>, double, double)>{};

  Future<void> _measure(String ch, int sizePx) async {
    final k = '$ch|$sizePx';
    if (_runs.containsKey(k)) return;
    final m = await Platform.call<Map<Object?, Object?>>('measureRun', {
      'text': ch,
      'size': sizePx.toDouble(),
      'typeface': 'regular',
    });
    final fm = await Platform.call<List<Object?>>('fontMetrics', {'size': sizePx.toDouble(), 'typeface': 'regular'});
    if (m == null || fm == null) return;
    _runs[k] = (
      (m['width']! as num).toDouble(),
      [for (final a in m['advances']! as List) (a as num).toDouble()],
      (fm[5]! as num).toDouble(),
      (fm[6]! as num).toDouble(),
    );
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, c) {
      final w = (c.maxWidth * dpr).round(), h = (c.maxHeight * dpr).round();
      final size = (w < h ? w : h) ~/ 2;
      final ch = widget.letter.toUpperCase();
      final k = '$ch|$size';
      if (!_runs.containsKey(k)) _measure(ch, size);
      return CustomPaint(size: Size(c.maxWidth, c.maxHeight), painter: _CirclePainter(ch, widget.color, w, h, size, _runs[k]));
    },
  );
}

class _CirclePainter extends CustomPainter {
  _CirclePainter(this.ch, this.color, this.w, this.h, this.sizePx, this.run);
  final String ch;
  final Color color;
  final int w, h, sizePx;
  final (double, List<double>, double, double)? run;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawOval(Rect.fromLTWH(0, 0, w / dpr, h / dpr), Paint()..color = color);
    final r = run;
    if (r == null) return;
    final (width, _, ascent, descent) = r;
    final x = (w ~/ 2) - width / 2;
    final base = h / 2 - (descent + ascent) / 2;
    paintGlyphs(canvas, Offset.zero, [ch], [x], base, sizePx.toDouble(), Face.regular, Colors.white, dpr);
  }

  @override
  bool shouldRepaint(_CirclePainter old) => old.ch != ch || old.color != color || old.run != run || old.w != w;
}
