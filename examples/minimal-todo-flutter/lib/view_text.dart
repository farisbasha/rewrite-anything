// A TextView's text, drawn by Flutter.
//
// A TextView lays its text out with android.text.StaticLayout and draws it with a TextPaint that has only ANTI_ALIAS_FLAG: no subpixel
// positioning, no linear text, so every glyph advance is the font's HINTED advance at that pixel size and every glyph sits on a whole
// pixel (TextView.java makeSingleLayout; packs/android-views-to-compose/mappings/text.md text.02). Flutter's paragraph code positions
// glyphs with subpixel, unhinted advances, so a Flutter `Text` of the same string, font and size is a few pixels narrower or wider
// over a line, and every glyph after the first lands somewhere else (packs/android-views-to-flutter/mappings/text.md).
//
// ViewText asks Android for the numbers of the layout a TextView would make (line breaks, line top / bottom / baseline, the x of
// every character, MainActivity.layoutText) and draws each glyph itself with Flutter's text engine at those whole-pixel positions.
// The pixels are Flutter's; only the measurements come from the platform (PREREG.md, "What the port may and may not do").
import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';

import 'defects.dart';
import 'platform.dart';

enum VGravity { top, center, bottom }

enum HGravity { start, center, end }

/// A typeface as the original names it: the platform default (Roboto), `sans-serif-medium`, the default bold, or a font file the
/// library ships (MaterialDateTimePicker's Roboto-Medium.ttf).
enum Face {
  regular('regular', null, FontWeight.w400),
  medium('medium', null, FontWeight.w500),
  bold('bold', null, FontWeight.w700),
  pickerMedium('asset:assets/fonts/Roboto-Medium.ttf', 'PickerRobotoMedium', FontWeight.w400);

  const Face(this.channel, this.family, this.weight);
  final String channel;
  final String? family;
  final FontWeight weight;
}

/// `android:textSize` read from XML: `getDimensionPixelSize`, sp * density rounded to whole pixels (text.01). Planted defect
/// d11-fractional-text keeps the fraction, as Flutter's `fontSize: sp` would.
double textPx(double sp, double dpr, {bool round = true}) {
  final raw = sp * dpr;
  if (!round || Defect.on('d11-fractional-text')) return raw;
  return (raw + 0.5).floorToDouble();
}

/// One line of a StaticLayout: its box and baseline (px, from the layout's top), and each character with its x (px).
class TextLine {
  TextLine(this.top, this.bottom, this.baseline, this.chars, this.xs, [this.end = 0]);
  final int top, bottom, baseline;
  final List<String> chars;
  final List<double> xs;

  /// x after the line's last character.
  final double end;
}

class AndroidTextLayout {
  AndroidTextLayout({
    required this.width,
    required this.desired,
    required this.height,
    required this.lines,
    required this.lineHeight,
    required this.endX,
    this.underline = const [0, 0],
  });
  final int width, desired, height, lineHeight;

  /// Paint.getUnderlinePosition / getUnderlineThickness of this paint (px).
  final List<double> underline;
  final List<TextLine> lines;

  /// x of the offset after the last character (the caret of a focused field).
  final double endX;

  static AndroidTextLayout fromChannel(Map<Object?, Object?> m) => AndroidTextLayout(
    width: m['width']! as int,
    desired: m['desired']! as int,
    height: m['height']! as int,
    lineHeight: m['lineHeight']! as int,
    endX: (m['endX']! as num).toDouble(),
    underline: [
      for (final v in (m['underline'] as List?) ?? const [0, 0]) (v as num).toDouble(),
    ],
    lines: [
      for (final l in (m['lines']! as List).cast<Map<Object?, Object?>>())
        TextLine(l['top']! as int, l['bottom']! as int, l['baseline']! as int, (l['chars']! as List).cast<String>(), [
          for (final x in l['x']! as List) (x as num).toDouble(),
        ], ((l['end'] as num?) ?? 0).toDouble()),
    ],
  );
}

/// What a TextView is asked to lay out. `widthPx` < 0: unbounded (wrap_content with no limit).
class TextRequest {
  const TextRequest({
    required this.text,
    required this.sizePx,
    required this.face,
    required this.widthPx,
    required this.exact,
    this.maxLines,
    this.ellipsize = false,
    this.includePad = true,
    this.align = HGravity.start,
    this.fakeBold = false,
  });
  final String text;
  final double sizePx;
  final Face face;
  final int widthPx;
  final bool exact, ellipsize, includePad, fakeBold;
  final int? maxLines;
  final HGravity align;

  String get key =>
      [text, sizePx, face.name, widthPx, exact, maxLines, ellipsize, includePad, align.name, fakeBold].join('\u0001');

  Map<String, Object?> get args => {
    'text': text,
    'size': sizePx,
    'typeface': face.channel,
    'fakeBold': fakeBold,
    'width': widthPx,
    'exact': exact,
    'maxLines': maxLines,
    'ellipsize': ellipsize,
    'includePad': includePad,
    'align': align.name,
  };
}

/// Layouts answered by Android, cached; a widget asking for one that is not here yet gets null and is rebuilt when it arrives
/// (one frame without text; a proof capture waits for three identical frames).
class TextLayouts extends ChangeNotifier {
  TextLayouts._();
  static final instance = TextLayouts._();
  final _done = <String, AndroidTextLayout>{};
  final _pending = <String>{};

  /// No Android side (widget tests): lay out with Flutter instead, a single line per paragraph.
  static bool useFlutterFallback = false;

  AndroidTextLayout? get(TextRequest r) {
    final hit = _done[r.key];
    if (hit != null) return hit;
    if (useFlutterFallback) return _done[r.key] = _flutterLayout(r);
    if (_pending.add(r.key)) {
      Platform.call<Map<Object?, Object?>>('layoutText', r.args).then((m) {
        _pending.remove(r.key);
        _done[r.key] = m == null ? _flutterLayout(r) : AndroidTextLayout.fromChannel(m);
        SchedulerBinding.instance.addPostFrameCallback((_) => notifyListeners());
        SchedulerBinding.instance.scheduleFrame();
      });
    }
    return null;
  }

  /// Fills the cache before the first frame for requests known in advance.
  Future<void> preload(Iterable<TextRequest> rs) async {
    await Future.wait([
      for (final r in rs)
        if (!_done.containsKey(r.key))
          Platform.call<Map<Object?, Object?>>('layoutText', r.args).then((m) {
            _done[r.key] = m == null ? _flutterLayout(r) : AndroidTextLayout.fromChannel(m);
          }),
    ]);
  }

  AndroidTextLayout _flutterLayout(TextRequest r) {
    final dpr = ui.PlatformDispatcher.instance.implicitView?.devicePixelRatio ?? 1;
    final tp = TextPainter(
      text: TextSpan(
        text: r.text,
        style: TextStyle(fontSize: r.sizePx / dpr, fontWeight: r.face.weight, fontFamily: r.face.family),
      ),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    final w = (tp.width * dpr).ceil();
    final h = (tp.height * dpr).ceil();
    final xs = <double>[];
    for (var i = 0; i < r.text.length; i++) {
      xs.add(tp.getOffsetForCaret(TextPosition(offset: i), Rect.zero).dx * dpr);
    }
    final base = (tp.computeDistanceToActualBaseline(TextBaseline.alphabetic) * dpr).round();
    return AndroidTextLayout(
      width: r.exact || r.widthPx >= 0 && w > r.widthPx ? math.max(0, r.widthPx) : w,
      desired: w,
      height: h,
      lineHeight: h,
      endX: tp.width * dpr,
      lines: [
        TextLine(0, h, base, [for (var i = 0; i < r.text.length; i++) r.text[i]], xs),
      ],
    );
  }
}

/// Views that place OTHER views by a text's measurements (a label's height, a line box) depend on this, so they are rebuilt when a
/// layout arrives after the first frame.
class TextLayoutsScope extends InheritedNotifier<TextLayouts> {
  TextLayoutsScope({super.key, required super.child}) : super(notifier: TextLayouts.instance);
  static void watch(BuildContext context) => context.dependOnInheritedWidgetOfExactType<TextLayoutsScope>();
}

/// One glyph as a Flutter paragraph, cached by character, size, face and colour.
class _Glyphs {
  static final _cache = <String, ui.Paragraph>{};

  static ui.Paragraph of(String ch, double sizePx, Face face, Color color, double dpr, {Paint? foreground}) {
    final k = '$ch|$sizePx|${face.name}|${color.toARGB32()}|$dpr|${foreground?.strokeWidth}';
    return _cache.putIfAbsent(k, () {
      final style = ui.TextStyle(
        color: foreground == null ? color : null,
        foreground: foreground,
        fontSize: sizePx / dpr,
        fontWeight: face.weight,
        fontFamily: face.family,
      );
      final b = ui.ParagraphBuilder(ui.ParagraphStyle(maxLines: 1))
        ..pushStyle(style)
        ..addText(ch);
      return b.build()..layout(const ui.ParagraphConstraints(width: double.infinity));
    });
  }
}

/// Skia's fake bold (Paint.setFakeBoldText): the glyph outline is stroked and filled with a width of size * k, k interpolated from
/// 1/24 at 9 px to 1/32 at 36 px (SkScalerContext, kStdFakeBold).
double fakeBoldStroke(double sizePx) {
  final t = ((sizePx - 9) / (36 - 9)).clamp(0.0, 1.0);
  return sizePx * (1 / 24 + (1 / 32 - 1 / 24) * t);
}

/// Draws [chars] at device-pixel positions [xs] on the baseline [baselinePx] (both from the canvas origin, in device px), each glyph
/// on a whole pixel, as a TextPaint without subpixel positioning does.
void paintGlyphs(
  Canvas canvas,
  Offset origin,
  List<String> chars,
  List<double> xs,
  double baselinePx,
  double sizePx,
  Face face,
  Color color,
  double dpr, {
  bool fakeBold = false,
}) {
  for (var i = 0; i < chars.length; i++) {
    final ch = chars[i];
    if (ch.trim().isEmpty) continue;
    final x = xs[i].roundToDouble();
    final passes = <Paint?>[
      null,
      if (fakeBold)
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = fakeBoldStroke(sizePx) / dpr
          ..color = color,
    ];
    for (final fg in passes) {
      final p = _Glyphs.of(ch, sizePx, face, color, dpr, foreground: fg);
      // SkParagraph draws a line on its baseline rounded to a whole logical pixel (TextLine.cpp, floor(baseline + 0.5))
      final drawn = (p.alphabeticBaseline + 0.5).floorToDouble();
      canvas.drawParagraph(p, origin + Offset(x / dpr, baselinePx.roundToDouble() / dpr - drawn));
    }
  }
}

/// A TextView (or the text of an EditText or Button). Sizes in dp as in the XML; padding is read like XML padding, whole pixels.
class ViewText extends StatefulWidget {
  const ViewText(
    this.text, {
    super.key,
    required this.sizeSp,
    required this.color,
    this.face = Face.regular,
    this.hGravity = HGravity.start,
    this.vGravity = VGravity.top,
    this.lines,
    this.maxLines,
    this.ellipsize = false,
    this.pad = EdgeInsets.zero,
    this.padPx,
    this.heightDp,
    this.matchWidth = false,
    this.includePad = true,
    this.allCaps = false,
    this.scrollToGravity = false,
    this.caret,
    this.semanticsLabel = '',
    this.isTextField = false,
    this.underline = false,
  });

  /// A URLSpan over the whole text (android:autoLink): underlined.

  final String text;
  final double sizeSp;
  final Color color;
  final Face face;
  final HGravity hGravity;
  final VGravity vGravity;

  /// `android:lines`: the height is n lines even with fewer.
  final int? lines;
  final int? maxLines;
  final bool ellipsize;

  /// Padding in dp, read as `getDimensionPixelSize` (rounded); [padPx] overrides it with exact pixels (drawable padding).
  final EdgeInsets pad;
  final EdgeInsets? padPx;

  /// A fixed height (a dimension in the XML); null = wrap_content unless the parent forces one.
  final double? heightDp;

  /// match_parent (or a weighted width): the box takes the parent's width and the text is laid out in it.
  final bool matchWidth;
  final bool includePad, allCaps;

  /// An EditText scrolls to its gravity edge (TextView.bringTextIntoView): bottom gravity keeps the last line in view, clipped.
  final bool scrollToGravity;

  /// A focused EditText's caret colour (colorControlActivated); null = no caret.
  final Color? caret;

  /// What the accessibility tree reports: '' = the text, null = nothing (a label drawn by another view).
  final String? semanticsLabel;
  final bool isTextField;
  final bool underline;

  @override
  State<ViewText> createState() => _ViewTextState();
}

class _ViewTextState extends State<ViewText> {
  @override
  void initState() {
    super.initState();
    TextLayouts.instance.addListener(_changed);
  }

  @override
  void dispose() {
    TextLayouts.instance.removeListener(_changed);
    super.dispose();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final dpr = MediaQuery.devicePixelRatioOf(context);
    final shown = widget.allCaps ? widget.text.toUpperCase() : widget.text;
    final pad =
        widget.padPx ??
        EdgeInsets.fromLTRB(
          (widget.pad.left * dpr).roundToDouble(),
          (widget.pad.top * dpr).roundToDouble(),
          (widget.pad.right * dpr).roundToDouble(),
          (widget.pad.bottom * dpr).roundToDouble(),
        );
    final sizePx = textPx(widget.sizeSp, dpr);
    final box = LayoutBuilder(
      builder: (context, c) {
        final bounded = c.hasBoundedWidth;
        final exact = widget.matchWidth || (bounded && c.minWidth == c.maxWidth);
        final avail = bounded ? (c.maxWidth * dpr).round() - pad.horizontal.round() : -1;
        final req = TextRequest(
          text: shown,
          sizePx: sizePx,
          face: widget.face,
          widthPx: avail,
          exact: exact && bounded,
          maxLines: widget.lines ?? widget.maxLines,
          ellipsize: widget.ellipsize,
          includePad: widget.includePad,
          align: widget.hGravity,
        );
        final layout = TextLayouts.instance.get(req);
        return _TextBox(
          layout: layout,
          widget: widget,
          sizePx: sizePx,
          pad: pad,
          dpr: dpr,
          matchWidth: widget.matchWidth || exact,
        );
      },
    );
    final label = widget.semanticsLabel == '' ? shown : widget.semanticsLabel;
    if (label == null) return ExcludeSemantics(child: box);
    return Semantics(
      container: true,
      label: widget.isTextField ? null : label,
      value: widget.isTextField ? label : null,
      textField: widget.isTextField,
      child: ExcludeSemantics(child: box),
    );
  }
}

class _TextBox extends LeafRenderObjectWidget {
  const _TextBox({
    required this.layout,
    required this.widget,
    required this.sizePx,
    required this.pad,
    required this.dpr,
    required this.matchWidth,
  });
  final AndroidTextLayout? layout;
  final ViewText widget;
  final double sizePx, dpr;
  final EdgeInsets pad;
  final bool matchWidth;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderTextBox(this);

  @override
  void updateRenderObject(BuildContext context, _RenderTextBox r) => r.config = this;
}

class _RenderTextBox extends RenderBox {
  _RenderTextBox(this._c);
  _TextBox _c;
  set config(_TextBox v) {
    _c = v;
    _syncCaret();
    markNeedsLayout();
  }

  // the caret's blink (Editor.Blink): visible when (uptime - showCursor) % 1000 < 500 at draw time, redrawn every 500 ms
  Timer? _blink;
  final _clock = Stopwatch()..start();
  int _showCursor = 0;

  void _syncCaret() {
    if (_c.widget.caret != null && _blink == null) {
      _showCursor = _clock.elapsedMilliseconds;
      _blink = Timer.periodic(const Duration(milliseconds: 500), (_) => markNeedsPaint());
    } else if (_c.widget.caret == null) {
      _blink?.cancel();
      _blink = null;
    }
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _syncCaret();
  }

  @override
  void detach() {
    _blink?.cancel();
    _blink = null;
    super.detach();
  }

  double _dy = 0; // px from the box top to the layout top

  int get _textH {
    final l = _c.layout;
    if (l == null) return 0;
    final n = _c.widget.lines;
    if (n != null && l.lines.length < n) return l.height + (n - l.lines.length) * l.lineHeight;
    return l.height;
  }

  @override
  void performLayout() {
    final l = _c.layout;
    final dpr = _c.dpr;
    final pad = _c.pad;
    final textW = l?.width ?? 0;
    final w = _c.matchWidth && constraints.hasBoundedWidth
        ? constraints.maxWidth
        : constraints.constrainWidth((textW + pad.horizontal) / dpr);
    final fixed = _c.widget.heightDp;
    final hPx = fixed != null ? (fixed * dpr).round().toDouble() : _textH + pad.vertical;
    final h = constraints.constrainHeight(hPx / dpr);
    size = Size(w, h);
    // TextView.getVerticalOffset: from the FINAL box height; no offset when the text is taller (text.04)
    final inner = (h * dpr).round() - pad.vertical.round();
    final t = _textH;
    _dy =
        pad.top +
        switch (_c.widget.vGravity) {
          VGravity.top => 0,
          VGravity.center => t < inner ? ((inner - t) ~/ 2).toDouble() : 0,
          VGravity.bottom => t < inner || _c.widget.scrollToGravity ? (inner - t).toDouble() : 0,
        };
  }

  @override
  double? computeDistanceToActualBaseline(TextBaseline baseline) {
    final l = _c.layout;
    if (l == null || l.lines.isEmpty) return null;
    return (_dy + l.lines.first.baseline) / _c.dpr;
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final l = _c.layout;
    if (l == null) return;
    final dpr = _c.dpr;
    final pad = _c.pad;
    final canvas = context.canvas;
    final clip = _c.widget.scrollToGravity;
    if (clip) {
      canvas.save();
      canvas.clipRect(
        Rect.fromLTRB(
          offset.dx + pad.left / dpr,
          offset.dy + pad.top / dpr,
          offset.dx + size.width - pad.right / dpr,
          offset.dy + size.height - pad.bottom / dpr,
        ),
      );
    }
    final origin = offset + Offset(pad.left / dpr, _dy / dpr);
    for (final line in l.lines) {
      paintGlyphs(canvas, origin, line.chars, line.xs, line.baseline.toDouble(), _c.sizePx, _c.widget.face, _c.widget.color, dpr);
      if (_c.widget.underline && line.xs.isNotEmpty) {
        // TextLine.drawStroke: a rect from the run's left to its right, top at baseline + underline position, anti-aliased
        final top = line.baseline + l.underline[0];
        canvas.drawRect(
          Rect.fromLTRB(
            origin.dx + line.xs.first / dpr,
            origin.dy + top / dpr,
            origin.dx + line.end / dpr,
            origin.dy + (top + l.underline[1]) / dpr,
          ),
          Paint()..color = _c.widget.color,
        );
      }
    }
    final caret = _c.widget.caret;
    if (caret != null && (_clock.elapsedMilliseconds - _showCursor) % 1000 < 500) {
      // abc_text_cursor_material: 2 dp wide, from the last line's top to its bottom, at max(0.5, horizontal - 0.5) px, truncated
      final last = l.lines.isEmpty ? null : l.lines.last;
      final top = last?.top ?? 0;
      final bottom = last?.bottom ?? l.height;
      final left = math.max(0.5, l.endX - 0.5).floorToDouble();
      final w = (2 * dpr).floorToDouble();
      canvas.drawRect(
        Rect.fromLTWH(origin.dx + left / dpr, origin.dy + top / dpr, w / dpr, (bottom - top) / dpr),
        Paint()..color = caret,
      );
    }
    if (clip) canvas.restore();
  }
}
