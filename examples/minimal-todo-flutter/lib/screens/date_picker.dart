// wdullaer MaterialDateTimePicker 1.5.1 (Apache-2.0), the DatePickerDialog the original opens, in Flutter. Sizes from the library's
// layouts with its phone dimensions (values-w270dp-h560dp) and its code (DatePickerDialog, MonthView, SimpleMonthView):
//   component width 270 dp; the day-of-week header 30 dp (12 dp text, no font padding, accent darkened: HSV value x 0.8); the
//   selected date 190 dp (gravity center: month 30 dp, day 100 dp with -10 dp margins, year 30 dp, no font padding); the view
//   animator 252 dp with 8 dp side padding holding the MonthView; the done row 56 dp (paddingBottom 8 dp, gravity end) with CANCEL
//   (marginEnd 8 dp) and OK (marginEnd 16 dp), minWidth 64 dp, 8 dp side padding, 14 sp in the library's Roboto-Medium.ttf, all caps.
//   MonthView: header 56 dp, rows (252 dp - 56 dp) / 6 (pixel offsets), month title 14 sp bold + fake bold at ((header - 12 sp) / 2),
//   day labels 12 sp Roboto-Medium.ttf fake bold at header - 6 sp, numbers 12 sp at ((row + 12 sp) / 2 - 1) + header, the selected
//   day in bold white over a 16 dp circle in the accent colour centred 12 sp / 3 above the baseline.
// The dialog is its own window: centred, the window behind dimmed 0.6 (the platform's backgroundDimAmount), elevation 16 dp.
// Canvas text of the MonthView: each run's advances come from Android (measureRun), Flutter draws the glyphs.
import 'package:flutter/material.dart';

import '../dates.dart';
import '../defects.dart';
import '../linear.dart';
import '../palette.dart';
import '../platform.dart';
import '../px.dart';
import '../shadow.dart';
import '../view_text.dart';
import '../widgets.dart';

/// Utils.darkenColor: the HSV value times 0.8, through Skia's SkRGBToHSV / SkHSVToColor (each channel rounded).
Color darkenColor(Color c) {
  final r = (c.r * 255).round(), g = (c.g * 255).round(), b = (c.b * 255).round();
  final mx = [r, g, b].reduce((a, x) => a > x ? a : x), mn = [r, g, b].reduce((a, x) => a < x ? a : x);
  final delta = mx - mn;
  var v = mx / 255.0;
  double h = 0, s = 0;
  if (delta != 0) {
    s = delta / mx;
    if (r == mx) {
      h = (g - b) / delta;
    } else if (g == mx) {
      h = 2 + (b - r) / delta;
    } else {
      h = 4 + (r - g) / delta;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  v *= 0.8;
  int rd(double x) => (x + 0.5).floor();
  final vb = rd(v * 255);
  if (s.abs() < 1 / 4096) return Color.fromARGB(255, vb, vb, vb);
  final hx = (h < 0 || h >= 360) ? 0.0 : h / 60;
  final w = hx.floorToDouble();
  final f = hx - w;
  final p = rd((1 - s) * v * 255), q = rd((1 - s * f) * v * 255), t = rd((1 - s * (1 - f)) * v * 255);
  final (rr, gg, bb) = switch (w.toInt()) {
    0 => (vb, t, p),
    1 => (q, vb, p),
    2 => (p, vb, t),
    3 => (p, q, vb),
    4 => (t, p, vb),
    _ => (vb, p, q),
  };
  return Color.fromARGB(255, rr, gg, bb);
}

class MinimalDatePicker extends StatefulWidget {
  const MinimalDatePicker({super.key, required this.initial, required this.dark});
  final DateTime initial;
  final bool dark;

  @override
  State<MinimalDatePicker> createState() => _MinimalDatePickerState();
}

class _MinimalDatePickerState extends State<MinimalDatePicker> {
  late DateTime _day = Defect.on('d8-wrong-day') ? widget.initial.add(const Duration(days: 1)) : widget.initial;

  @override
  Widget build(BuildContext context) {
    TextLayoutsScope.watch(context);
    final p = Palette(widget.dark);
    final accent = p.accent;
    final d = _day;
    final mH = _noPadHeight(30), dH = _noPadHeight(100), yH = _noPadHeight(30);
    final margin = pxSize(-10); // getDimensionPixelSize(-10 dp)
    final group = mH + dH + 2 * margin + yH;
    final top = (pxSize(190) - group) ~/ 2;
    final monthText = formatDate('MMM', d).toUpperCase();
    final weekday = formatDate('EEEE', d).toUpperCase();
    final nav = Navigator.of(context);
    return FloorCenter(
      child: SizedBox(
        width: dp(270),
        // the dialog window's shadow: elevation 16 dp, Android's light (shadow.dart)
        child: ElevationShadow(
          elevationDp: 16,
          radiusDp: 2,
          child: Material(
            color: widget.dark ? const Color(0xFF424242) : Palette.white,
            borderRadius: BorderRadius.circular(dp(2)),
            clipBehavior: Clip.none,
            child: ColoredBox(
              color: widget.dark ? const Color(0xFF424242) : Palette.white,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    container: true,
                    label: weekday,
                    child: ExcludeSemantics(
                      child: SizedBox(
                        height: dp(30),
                        child: ColoredBox(
                          color: darkenColor(accent),
                          child: FloorCenter(
                            child: ViewText(weekday, sizeSp: 12, color: Palette.white, includePad: false, semanticsLabel: null),
                          ),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(
                    height: dp(190),
                    child: ColoredBox(
                      color: accent,
                      child: Stack(
                        children: [
                          _node(formatDate('MMMM d', d), top, mH + dH + margin * 2),
                          _node(monthText, top, mH),
                          // an accessibility frame is clipped to its parent: the day ends where "March 14" ends
                          _node(formatDate('dd', d), top + mH + margin, (mH + dH + 2 * margin - (mH + margin)).clamp(0, dH)),
                          _node(formatDate('yyyy', d), top + mH + dH + 2 * margin, yH),
                          _text(monthText, 30, top, mH, VGravity.bottom, Palette.white),
                          _text(formatDate('dd', d), 100, top + mH + margin, dH, VGravity.center, Palette.white),
                          _text(formatDate('yyyy', d), 30, top + mH + dH + 2 * margin, yH, VGravity.top, const Color(0x76FFFFFF)),
                        ],
                      ),
                    ),
                  ),
                  Semantics(
                    container: true,
                    label: 'Month grid of days: ${formatDate('MMMM d, yyyy', d)}',
                    child: SizedBox(
                      height: dp(252),
                      child: Padding(
                        padding: EdgeInsets.symmetric(horizontal: dp(8)),
                        child: MonthView(
                          selected: d,
                          dark: widget.dark,
                          accent: accent,
                          onPick: (day) => setState(() => _day = day),
                        ),
                      ),
                    ),
                  ),
                  SizedBox(
                    height: dp(56),
                    child: Padding(
                      padding: EdgeInsets.only(bottom: dp(8)),
                      child: Linear(
                        vertical: false,
                        main: G.end,
                        cross: G.center,
                        children: [
                          LP(
                            margin: EdgeInsets.only(right: dp(8)),
                            child: _Button('Cancel', accent, () => nav.pop()),
                          ),
                          LP(
                            margin: EdgeInsets.only(right: dp(16)),
                            child: _Button('OK', accent, () => nav.pop(_day)),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The height of a TextView with includeFontPadding false: descent - ascent of its paint at the whole-pixel size.
  int _noPadHeight(double size) {
    final l = TextLayouts.instance.get(
      TextRequest(text: 'X', sizePx: textPx(size, dpr), face: Face.regular, widthPx: -1, exact: false, includePad: false),
    );
    return l?.height ?? 0;
  }

  Widget _node(String label, int y, int h) => Positioned(
    left: 0,
    right: 0,
    top: lg(y),
    height: lg(h),
    child: Semantics(container: true, label: label, child: const SizedBox.expand()),
  );

  Widget _text(String t, double size, int y, int h, VGravity g, Color c) => Positioned(
    left: 0,
    right: 0,
    top: lg(y),
    height: lg(h),
    child: ViewText(
      t,
      sizeSp: size,
      color: c,
      hGravity: HGravity.center,
      vGravity: g,
      includePad: false,
      matchWidth: true,
      heightDp: lg(h),
      semanticsLabel: null,
    ),
  );
}

/// mdtp_ActionButton.Text: minWidth 64 dp, height 48 dp, padding 8 dp, gravity center, the accent colour, all caps, the library's
/// Roboto-Medium (DatePickerDialog sets it with TypefaceHelper).
class _Button extends StatelessWidget {
  const _Button(this.text, this.color, this.onTap);
  final String text;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Tap(
    label: text.toUpperCase(),
    onTap: onTap,
    child: ConstrainedBox(
      constraints: BoxConstraints(minWidth: dp(64), minHeight: dp(48), maxHeight: dp(48)),
      child: FloorCenter(
        child: ViewText(
          text,
          sizeSp: 14,
          color: color,
          face: Face.pickerMedium,
          allCaps: true,
          pad: const EdgeInsets.symmetric(horizontal: 8),
          semanticsLabel: null,
        ),
      ),
    ),
  );
}

/// MonthView / SimpleMonthView of March 2030 (the selected month), drawn as the library draws it on its Canvas.
class MonthView extends StatefulWidget {
  const MonthView({super.key, required this.selected, required this.dark, required this.accent, required this.onPick});
  final DateTime selected;
  final bool dark;
  final Color accent;
  final ValueChanged<DateTime> onPick;

  @override
  State<MonthView> createState() => _MonthViewState();
}

class _Run {
  _Run(this.width, this.advances);
  final double width;
  final List<double> advances;
}

class _MonthViewState extends State<MonthView> {
  static final _runs = <String, _Run>{};

  _Run? _run(String text, int sizePx, Face face, bool fakeBold) {
    final k = '$text|$sizePx|${face.name}|$fakeBold';
    final hit = _runs[k];
    if (hit != null) return hit;
    Platform.call<Map<Object?, Object?>>('measureRun', {
      'text': text,
      'size': sizePx.toDouble(),
      'typeface': face.channel,
      'fakeBold': fakeBold,
    }).then((m) {
      if (m == null) return;
      _runs[k] = _Run((m['width']! as num).toDouble(), [for (final a in m['advances']! as List) (a as num).toDouble()]);
      if (mounted) setState(() {});
    });
    return null;
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, c) {
      final width = (c.maxWidth * dpr).round();
      final header = pxOffset(56);
      final rowH = (pxOffset(252) - header) ~/ 6;
      final sel = widget.selected;
      final first = DateTime(sel.year, sel.month, 1);
      final offset = first.weekday % 7; // Sunday first (en-US)
      final days = DateTime(sel.year, sel.month + 1, 0).day;
      final cellW = width ~/ 7;
      final numSize = pxSize(12), labelSize = pxSize(12), titleSize = pxSize(14);
      final runs = <String, _Run?>{
        't': _run(formatDate('MMMM yyyy', sel), titleSize, Face.bold, true),
        for (final l in ['S', 'M', 'T', 'W', 'F']) 'l$l': _run(l, labelSize, Face.pickerMedium, true),
        for (var day = 1; day <= days; day++) 'n$day': _run('$day', numSize, day == sel.day ? Face.bold : Face.regular, false),
      };
      return Stack(
        children: [
          Positioned.fill(
            child: CustomPaint(
              painter: _MonthPainter(
                sel: sel,
                dark: widget.dark,
                accent: widget.accent,
                width: width,
                header: header,
                rowH: rowH,
                offset: offset,
                days: days,
                numSize: numSize,
                labelSize: labelSize,
                titleSize: titleSize,
                runs: runs,
              ),
            ),
          ),
          // MonthViewTouchHelper.getItemBounds: x = column * (width / 7), y = header + row * rowHeight, one node per day
          for (var day = 1; day <= days; day++)
            Positioned(
              left: lg((offset + day - 1) % 7 * cellW),
              top: lg(header + (offset + day - 1) ~/ 7 * rowH),
              width: lg(cellW),
              height: lg(rowH),
              child: Tap(
                label: '${formatDate('dd MMMM yyyy', DateTime(sel.year, sel.month, day))}${day == sel.day ? ' selected' : ''}',
                button: false,
                onTap: () => widget.onPick(DateTime(sel.year, sel.month, day)),
                child: const SizedBox.expand(),
              ),
            ),
        ],
      );
    },
  );
}

class _MonthPainter extends CustomPainter {
  _MonthPainter({
    required this.sel,
    required this.dark,
    required this.accent,
    required this.width,
    required this.header,
    required this.rowH,
    required this.offset,
    required this.days,
    required this.numSize,
    required this.labelSize,
    required this.titleSize,
    required this.runs,
  });
  final DateTime sel;
  final bool dark;
  final Color accent;
  final int width, header, rowH, offset, days, numSize, labelSize, titleSize;
  final Map<String, _Run?> runs;

  /// Canvas.drawText with Paint.Align.CENTER: the run starts at x - measureText / 2, each glyph after the previous one's advance.
  void _centred(
    Canvas canvas,
    String text,
    _Run? r,
    double x,
    double y,
    int size,
    Face face,
    Color color, {
    bool fakeBold = false,
  }) {
    if (r == null) return;
    final xs = <double>[];
    var at = x - r.width / 2;
    for (var i = 0; i < text.length; i++) {
      xs.add(at);
      at += r.advances[i];
    }
    paintGlyphs(
      canvas,
      Offset.zero,
      [for (var i = 0; i < text.length; i++) text[i]],
      xs,
      y,
      size.toDouble(),
      face,
      color,
      dpr,
      fakeBold: fakeBold,
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    final dayText = dark ? Palette.white : const Color(0xFF212121);
    final monthDay = dark ? const Color(0xFFB4B4B4) : const Color(0xFF767676);
    // drawMonthTitle: x = width / 2, y = (header - labelSize) / 2
    _centred(
      canvas,
      formatDate('MMMM yyyy', sel),
      runs['t'],
      (width ~/ 2).toDouble(),
      ((header - labelSize) ~/ 2).toDouble(),
      titleSize,
      Face.bold,
      dayText,
      fakeBold: true,
    );
    // drawMonthDayLabels: y = header - labelSize / 2, x = (2i + 1) * (width / 14) with integer division
    final half = width ~/ 14;
    const names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (var i = 0; i < 7; i++) {
      _centred(
        canvas,
        names[i],
        runs['l${names[i]}'],
        ((2 * i + 1) * half).toDouble(),
        (header - labelSize ~/ 2).toDouble(),
        labelSize,
        Face.pickerMedium,
        monthDay,
        fakeBold: true,
      );
    }
    // drawMonthNums: y = ((rowH + numSize) / 2 - 1) + header; x = (int)((2j + 1) * width / 14.0)
    var y = ((rowH + numSize) ~/ 2 - 1) + header;
    final dayHalf = width / 14.0;
    var j = offset;
    for (var day = 1; day <= days; day++) {
      final x = ((2 * j + 1) * dayHalf).toInt();
      final selected = day == sel.day;
      if (selected) {
        canvas.drawCircle(Offset(x / dpr, (y - numSize ~/ 3) / dpr), pxSize(16) / dpr, Paint()..color = accent);
      }
      _centred(
        canvas,
        '$day',
        runs['n$day'],
        x.toDouble(),
        y.toDouble(),
        numSize,
        selected ? Face.bold : Face.regular,
        selected ? Palette.white : dayText,
      );
      j++;
      if (j == 7) {
        j = 0;
        y += rowH;
      }
    }
  }

  @override
  bool shouldRepaint(_MonthPainter old) => true;
}
