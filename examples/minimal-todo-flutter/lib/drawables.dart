// The original's drawables, drawn by Flutter. The PNGs and 9-patches are the original's and the Support Library 23.1's own
// (drawable-xxhdpi, Apache-2.0 / MIT, see MAPPING.md), copied as assets; the one vector drawable is drawn from its path data.
//
// Android loads a drawable-xxhdpi bitmap on a 420 dpi screen scaled by 420/480 when it is decoded (BitmapFactory inDensity /
// inTargetDensity): its size is (int)(w * scale + 0.5) px and it is drawn one bitmap pixel per screen pixel. A 9-patch keeps its
// 1-pixel border out of the bitmap; its stretch, padding and optical (layout) bounds are read from the border and scaled the same
// way (NinePatch chunk scaling, (int)(v * scale + 0.5)). Flutter does the same here: decode at the scaled size, draw in device
// pixels (packs/android-views-to-flutter/mappings/widgets.md).
//
// Except a 9-patch's pixels: since API 28 Resources decode drawables with ImageDecoder, whose computeDensity keeps a 9-patch at
// its source density ("Scaling up nine-patch divs is imprecise and is better handled at draw time"). NinePatchDrawable.draw
// then scales the canvas by target/source density about the bounds' top-left and draws the 480 dpi lattice into
// Math.round(bounds / scale): its lines land at fractional device rows, filtered (PORT-LOG entry 21). Its size, padding and
// optical insets are still scaleFromDensity(v, 480, 420, true) = Math.round.
import 'dart:async';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

/// The density a drawable-xxhdpi resource was made for.
const xxhdpi = 3.0;

class NinePatchInfo {
  NinePatchInfo(this.stretchX, this.stretchY, this.padding, this.optical, this.source, this.sourceStretchX, this.sourceStretchY);

  /// The bitmap at its source density (border stripped), drawn scaled at draw time; and its stretch ranges in that bitmap.
  final ui.Image source;
  final (int, int) sourceStretchX, sourceStretchY;

  /// The stretchable column and row ranges (px of the scaled bitmap, end exclusive).
  final (int, int) stretchX, stretchY;

  /// Padding and optical insets (left, top, right, bottom), px of the scaled bitmap.
  final List<int> padding, optical;
}

class Bitmap {
  Bitmap(this.image, this.nine);
  final ui.Image image;
  final NinePatchInfo? nine;
  int get width => image.width;
  int get height => image.height;
}

class Drawables {
  Drawables._();
  static final _map = <String, Bitmap>{};
  static double _dpr = 2.625;

  static Bitmap get(String name) => _map[name]!;
  static bool has(String name) => _map.containsKey(name);

  /// (int)(v * scale + 0.5): Android's bitmap density scaling.
  static int scaled(int v) => (v * _dpr / xxhdpi + 0.5).floor();

  /// Target / source density of a drawable-xxhdpi resource (420 / 480 on the proof's emulator).
  static double get densityScale => _dpr / xxhdpi;

  static const names = [
    'abc_btn_check_to_on_mtrl_000',
    'abc_btn_check_to_on_mtrl_015',
    'abc_btn_switch_to_on_mtrl_00001.9',
    'abc_btn_switch_to_on_mtrl_00012.9',
    'abc_ic_ab_back_mtrl_am_alpha',
    'abc_ic_menu_moreoverflow_mtrl_alpha',
    'abc_switch_track_mtrl_alpha.9',
    'abc_textfield_activated_mtrl_alpha.9',
    'abc_textfield_default_mtrl_alpha.9',
    'ic_add_alarm_grey_200_24dp',
    'ic_add_white_24dp',
    'ic_alarm_add_white_24dp',
    'ic_clear_white_24dp',
    'ic_menu_overflow_light',
    'ic_send_white_18dp',
    'ic_snooze_black_24dp',
    'ic_snooze_white_24dp',
    'ic_launcher',
  ];

  /// Loads every drawable before the first frame, at the device's density.
  static Future<void> load(double dpr, {AssetBundle? bundle}) async {
    _dpr = dpr;
    final b = bundle ?? rootBundle;
    for (final n in names) {
      final bytes = (await b.load('assets/drawable/$n.png')).buffer.asUint8List();
      _map[n] = n.endsWith('.9') ? await _nine(bytes) : await _plain(bytes);
    }
  }

  static Future<ui.Image> _decode(Uint8List bytes, int? w, int? h) async {
    final codec = await ui.instantiateImageCodec(bytes, targetWidth: w, targetHeight: h);
    return (await codec.getNextFrame()).image;
  }

  static Future<Bitmap> _plain(Uint8List bytes) async {
    final full = await _decode(bytes, null, null);
    final data = (await full.toByteData(format: ui.ImageByteFormat.rawRgba))!.buffer.asUint8List();
    final img = await _scale(data, full.width, 0, 0, full.width, full.height);
    return Bitmap(img, null);
  }

  /// BitmapFactory's density scaling (inScaled): the decoded bitmap drawn on a canvas scaled to (int)(w * scale + 0.5) px with a
  /// bilinear filter (premultiplied, edges clamped). Flutter's own resize at decode (`targetWidth`) filters differently and moved
  /// the anti-aliased rows of the EditText's line (PORT-LOG entry 17).
  static Future<ui.Image> _scale(Uint8List rgba, int stride, int x0, int y0, int w, int h) {
    final tw = scaled(w), th = scaled(h);
    final sx = tw / w, sy = th / h;
    // premultiply once
    final pm = Float64List(w * h * 4);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        final i = ((y0 + y) * stride + x0 + x) * 4, o = (y * w + x) * 4;
        final a = rgba[i + 3] / 255;
        pm[o] = rgba[i] * a;
        pm[o + 1] = rgba[i + 1] * a;
        pm[o + 2] = rgba[i + 2] * a;
        pm[o + 3] = rgba[i + 3].toDouble();
      }
    }
    final out = Uint8List(tw * th * 4);
    for (var j = 0; j < th; j++) {
      final v = ((j + 0.5) / sy - 0.5).clamp(0.0, h - 1.0);
      final y1 = v.floor(), y2 = math.min(h - 1, y1 + 1), fy = v - y1;
      for (var i = 0; i < tw; i++) {
        final u = ((i + 0.5) / sx - 0.5).clamp(0.0, w - 1.0);
        final x1 = u.floor(), x2 = math.min(w - 1, x1 + 1), fx = u - x1;
        final o = (j * tw + i) * 4;
        final c = List<double>.filled(4, 0);
        for (var k = 0; k < 4; k++) {
          double at(int x, int y) => pm[(y * w + x) * 4 + k];
          c[k] = (at(x1, y1) * (1 - fx) + at(x2, y1) * fx) * (1 - fy) + (at(x1, y2) * (1 - fx) + at(x2, y2) * fx) * fy;
        }
        final a = c[3];
        out[o + 3] = a.round().clamp(0, 255);
        if (a > 0) {
          out[o] = (c[0] / (a / 255)).round().clamp(0, 255);
          out[o + 1] = (c[1] / (a / 255)).round().clamp(0, 255);
          out[o + 2] = (c[2] / (a / 255)).round().clamp(0, 255);
        }
      }
    }
    final done = Completer<ui.Image>();
    ui.decodeImageFromPixels(out, tw, th, ui.PixelFormat.rgba8888, done.complete);
    return done.future;
  }

  static Future<Bitmap> _nine(Uint8List bytes) async {
    final codec = await ui.instantiateImageCodec(bytes);
    final full = (await codec.getNextFrame()).image;
    final data = (await full.toByteData(format: ui.ImageByteFormat.rawRgba))!;
    final w = full.width, h = full.height;
    int px(int x, int y) => data.getUint32((y * w + x) * 4); // RGBA
    bool black(int v) => v == 0x000000FF;
    bool red(int v) => v == 0xFF0000FF;
    (int, int) run(Iterable<int> vs, bool Function(int) test) {
      final l = vs.toList();
      final s = l.indexWhere(test);
      final e = l.lastIndexWhere(test);
      return s < 0 ? (0, l.length) : (s, e + 1);
    }

    final top = [for (var x = 1; x < w - 1; x++) px(x, 0)];
    final left = [for (var y = 1; y < h - 1; y++) px(0, y)];
    final bottom = [for (var x = 1; x < w - 1; x++) px(x, h - 1)];
    final right = [for (var y = 1; y < h - 1; y++) px(w - 1, y)];
    final sx = run(top, black), sy = run(left, black);
    final padX = run(bottom, black), padY = run(right, black);
    int lead(List<int> l) => l.takeWhile(red).length;
    int trail(List<int> l) => l.reversed.takeWhile(red).length;
    final iw = w - 2, ih = h - 2;
    // the bitmap without its border (aapt strips it when it compiles a 9-patch), scaled for the density
    final img = await _scale(data.buffer.asUint8List(), w, 1, 1, iw, ih);
    final raw = Uint8List(iw * ih * 4);
    final all = data.buffer.asUint8List();
    for (var y = 0; y < ih; y++) {
      raw.setRange(y * iw * 4, (y + 1) * iw * 4, all, ((y + 1) * w + 1) * 4);
    }
    final rawDone = Completer<ui.Image>();
    ui.decodeImageFromPixels(raw, iw, ih, ui.PixelFormat.rgba8888, rawDone.complete);
    final source = await rawDone.future;
    int s(int v) => scaled(v);
    return Bitmap(
      img,
      NinePatchInfo(
        (s(sx.$1), s(sx.$2)),
        (s(sy.$1), s(sy.$2)),
        [s(padX.$1), s(padY.$1), s(iw - padX.$2), s(ih - padY.$2)],
        [s(lead(bottom)), s(lead(right)), s(trail(bottom)), s(trail(right))],
        source,
        sx,
        sy,
      ),
    );
  }
}

/// A Drawable's colour filter: SRC_IN (a tint) or MULTIPLY (SwitchCompat's thumb).
ColorFilter? tintFilter(Color? tint, {bool multiply = false}) =>
    tint == null ? null : ColorFilter.mode(tint, multiply ? BlendMode.modulate : BlendMode.srcIn);

/// Draws [b] into [dst] (device pixels from the canvas origin): a plain bitmap at its own size placed at dst's top-left, or a
/// 9-patch stretched to dst.
void drawBitmap(Canvas canvas, Bitmap b, Rect dstPx, double dpr, {Color? tint, bool multiply = false}) {
  final paint = Paint()
    ..filterQuality = FilterQuality.low
    ..colorFilter = tintFilter(tint, multiply: multiply);
  canvas.save();
  canvas.scale(1 / dpr);
  final n = b.nine;
  if (n == null) {
    canvas.drawImage(b.image, dstPx.topLeft, paint);
  } else {
    // NinePatchDrawable.draw: canvas.scale(target / source density, about the bounds' top-left), the lattice drawn into
    // bounds.left + Math.round(bounds.width() / scale) (and the same for the height)
    final scale = Drawables.densityScale;
    final center = Rect.fromLTRB(
      n.sourceStretchX.$1.toDouble(),
      n.sourceStretchY.$1.toDouble(),
      n.sourceStretchX.$2.toDouble(),
      n.sourceStretchY.$2.toDouble(),
    );
    canvas.translate(dstPx.left, dstPx.top);
    canvas.scale(scale);
    final w = (dstPx.width / scale).round().toDouble(), h = (dstPx.height / scale).round().toDouble();
    canvas.drawImageNine(n.source, center, Rect.fromLTWH(0, 0, w, h), paint);
  }
  canvas.restore();
}

/// An ImageView / background drawable as a widget: [centred] puts the bitmap's own size in the middle of the box (integer division,
/// as Drawable bounds are ints), otherwise a 9-patch fills the box.
class DrawableBox extends LeafRenderObjectWidget {
  const DrawableBox(
    this.name, {
    super.key,
    this.tint,
    this.multiply = false,
    this.centred = true,
    this.insetsPx,
    this.stretch = false,
  });
  final String name;
  final Color? tint;
  final bool multiply, centred;

  /// ImageView scaleType centerCrop / fitXY of a square bitmap in a square box: the bitmap scaled to the box (bilinear, as an
  /// ImageView's paint has FILTER_BITMAP_FLAG).
  final bool stretch;

  /// An InsetDrawable around the bitmap (px).
  final EdgeInsets? insetsPx;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderDrawable(this, MediaQuery.devicePixelRatioOf(context));

  @override
  void updateRenderObject(BuildContext context, _RenderDrawable r) {
    r
      ..w = this
      ..dpr = MediaQuery.devicePixelRatioOf(context)
      ..markNeedsPaint();
  }
}

class _RenderDrawable extends RenderBox {
  _RenderDrawable(this.w, this.dpr);
  DrawableBox w;
  double dpr;

  @override
  bool get sizedByParent => false;

  @override
  void performLayout() {
    final b = Drawables.get(w.name);
    size = constraints.constrain(Size(b.width / dpr, b.height / dpr));
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final b = Drawables.get(w.name);
    final o = Offset((offset.dx * dpr).roundToDouble(), (offset.dy * dpr).roundToDouble());
    final bw = (size.width * dpr).round(), bh = (size.height * dpr).round();
    Rect dst;
    if (b.nine == null && w.stretch) {
      final c = context.canvas;
      c.save();
      c.scale(1 / dpr);
      c.drawImageRect(
        b.image,
        Rect.fromLTWH(0, 0, b.width.toDouble(), b.height.toDouble()),
        Rect.fromLTWH(o.dx, o.dy, bw.toDouble(), bh.toDouble()),
        Paint()..filterQuality = FilterQuality.low,
      );
      c.restore();
      return;
    }
    if (b.nine == null && w.centred) {
      final l = (bw - b.width) ~/ 2, t = (bh - b.height) ~/ 2;
      dst = Rect.fromLTWH(o.dx + l, o.dy + t, b.width.toDouble(), b.height.toDouble());
    } else {
      final i = w.insetsPx ?? EdgeInsets.zero;
      dst = Rect.fromLTRB(o.dx + i.left, o.dy + i.top, o.dx + bw - i.right, o.dy + bh - i.bottom);
    }
    drawBitmap(context.canvas, b, dst, dpr, tint: w.tint, multiply: w.multiply);
  }
}

/// A VectorDrawable path (`android:pathData`) as a Flutter Path, in viewport units. Supports the commands the original's vectors use:
/// M m L l H h V v C c Z z.
Path vectorPath(String d) {
  final p = Path();
  final tokens = RegExp(r'[MmLlHhVvCcZz]|-?\d*\.?\d+(?:e-?\d+)?').allMatches(d).map((m) => m[0]!).toList();
  var i = 0;
  var cmd = 'M';
  double x = 0, y = 0, sx = 0, sy = 0;
  double num() => double.parse(tokens[i++]);
  bool isCmd(String t) => RegExp(r'^[A-Za-z]$').hasMatch(t);
  while (i < tokens.length) {
    if (isCmd(tokens[i])) cmd = tokens[i++];
    switch (cmd) {
      case 'M' || 'm':
        final nx = num(), ny = num();
        x = cmd == 'm' ? x + nx : nx;
        y = cmd == 'm' ? y + ny : ny;
        sx = x;
        sy = y;
        p.moveTo(x, y);
        cmd = cmd == 'm' ? 'l' : 'L';
      case 'L' || 'l':
        final nx = num(), ny = num();
        x = cmd == 'l' ? x + nx : nx;
        y = cmd == 'l' ? y + ny : ny;
        p.lineTo(x, y);
      case 'H' || 'h':
        final nx = num();
        x = cmd == 'h' ? x + nx : nx;
        p.lineTo(x, y);
      case 'V' || 'v':
        final ny = num();
        y = cmd == 'v' ? y + ny : ny;
        p.lineTo(x, y);
      case 'C' || 'c':
        final a = [num(), num(), num(), num(), num(), num()];
        if (cmd == 'c') {
          p.cubicTo(x + a[0], y + a[1], x + a[2], y + a[3], x + a[4], y + a[5]);
          x += a[4];
          y += a[5];
        } else {
          p.cubicTo(a[0], a[1], a[2], a[3], a[4], a[5]);
          x = a[4];
          y = a[5];
        }
      case 'Z' || 'z':
        p.close();
        x = sx;
        y = sy;
      default:
        i++;
    }
  }
  return p;
}

/// ic_content_copy_black_24dp.xml (Material icon, Apache-2.0): 24 x 24 viewport.
const copyIconPath =
    'M16,1L4,1c-1.1,0 -2,0.9 -2,2v14h2L4,3h12L16,1zM19,5L8,5c-1.1,0 -2,0.9 -2,2v14c0,1.1 0.9,2 2,2h11c1.1,0 2,-0.9 2,-2L21,7c0,-1.1 -0.9,-2 -2,-2zM19,21L8,21L8,7h11v14z';

/// A VectorDrawable used as a View background: the viewport scaled to the view's bounds, filled with [color] (backgroundTint
/// SRC_IN over the path's fill).
class VectorBox extends StatelessWidget {
  const VectorBox(this.pathData, {super.key, required this.color, this.viewport = 24});
  final String pathData;
  final Color color;
  final double viewport;

  @override
  Widget build(BuildContext context) => CustomPaint(painter: _VectorPainter(vectorPath(pathData), color, viewport));
}

class _VectorPainter extends CustomPainter {
  _VectorPainter(this.path, this.color, this.viewport);
  final Path path;
  final Color color;
  final double viewport;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / viewport, size.height / viewport);
    canvas.drawPath(path, Paint()..color = color);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_VectorPainter old) => old.color != color || old.path != path;
}

/// Smallest of two ints (Dart's `min` on num).
int imin(int a, int b) => math.min(a, b);

/// An ImageView with scaleType FIT_CENTER (the default): the bitmap scaled to fit the content box (up or down), centred with float
/// offsets (Matrix.setRectToRect, ScaleToFit.CENTER), filtered. Without a fixed height it wraps: the bitmap's height plus padding.
class FitCenterImage extends StatelessWidget {
  const FitCenterImage(this.name, {super.key, required this.padPx, this.wrapHeight = true});
  final String name;
  final int padPx;
  final bool wrapHeight;

  @override
  Widget build(BuildContext context) {
    final b = Drawables.get(name);
    final paint = CustomPaint(painter: _FitPainter(b, padPx), size: Size.infinite);
    return wrapHeight ? SizedBox(height: (b.height + 2 * padPx) / _dpr, child: paint) : SizedBox.expand(child: paint);
  }
}

double get _dpr => Drawables._dpr;

class _FitPainter extends CustomPainter {
  _FitPainter(this.b, this.pad);
  final Bitmap b;
  final int pad;

  @override
  void paint(Canvas canvas, Size size) {
    final dpr = _dpr;
    final cw = (size.width * dpr).round() - 2 * pad, ch = (size.height * dpr).round() - 2 * pad;
    final s = math.min(cw / b.width, ch / b.height);
    final dx = (cw - b.width * s) * 0.5, dy = (ch - b.height * s) * 0.5;
    canvas.save();
    canvas.scale(1 / dpr);
    canvas.drawImageRect(
      b.image,
      Rect.fromLTWH(0, 0, b.width.toDouble(), b.height.toDouble()),
      Rect.fromLTWH(pad + dx, pad + dy, b.width * s, b.height * s),
      Paint()..filterQuality = FilterQuality.low,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_FitPainter old) => old.b != b || old.pad != pad;
}

/// An ImageButton: its style (Widget.ImageButton) sets scaleType CENTER, so the bitmap keeps its size, centred in the content box
/// with `Math.round((box - bitmap) * 0.5f)` (ImageView.configureBounds), and is not clipped to the padding (cropToPadding false).
/// Without a fixed height it wraps: the bitmap's height plus padding.
class CenterImage extends StatelessWidget {
  const CenterImage(this.name, {super.key, required this.padPx});
  final String name;
  final int padPx;

  @override
  Widget build(BuildContext context) {
    final b = Drawables.get(name);
    return SizedBox(
      height: (b.height + 2 * padPx) / _dpr,
      child: CustomPaint(painter: _CenterPainter(b, padPx), size: Size.infinite),
    );
  }
}

class _CenterPainter extends CustomPainter {
  _CenterPainter(this.b, this.pad);
  final Bitmap b;
  final int pad;

  @override
  void paint(Canvas canvas, Size size) {
    final dpr = _dpr;
    final cw = (size.width * dpr).round() - 2 * pad, ch = (size.height * dpr).round() - 2 * pad;
    final dx = ((cw - b.width) * 0.5 + 0.5).floorToDouble(), dy = ((ch - b.height) * 0.5 + 0.5).floorToDouble();
    canvas.save();
    canvas.scale(1 / dpr);
    canvas.drawImage(b.image, Offset(pad + dx, pad + dy), Paint()..filterQuality = FilterQuality.low);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_CenterPainter old) => old.b != b || old.pad != pad;
}
