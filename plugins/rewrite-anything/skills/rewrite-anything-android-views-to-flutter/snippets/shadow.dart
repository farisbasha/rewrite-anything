// A View's elevation shadow, as Android draws it, painted by Flutter.
//
// Android (HWUI, API 34) draws an elevated view's shadow with SkShadowUtils::DrawShadow and a POINT light: at the top centre of the
// display (x = displayWidth / 2, y = light_y 0 dp, z = light_z 500 dp, ThreadedRenderer.setLightCenter, values/dimens.xml), radius
// light_radius 800 dp, ambient alpha 0.039 and spot alpha 0.19 of black. On the GPU (Ganesh) a rect, round rect or circle takes the
// analytic path (SurfaceDrawContext::drawFastShadow, ShadowRRectOp): an ambient and a spot round rect, each with a penumbra whose
// coverage is the falloff exp(-4 (1 - t)^2) - 0.018 of the distance into it.
// Flutter's `Material(elevation:)` draws a DIRECTIONAL light from above at 45 degrees, spot alpha 0.25: under a popup at the top of
// the screen its shadow is a band 16 dp low that Android's is not (PORT-LOG, iteration 1). So the port computes Android's shadow
// itself, pixel by pixel, with the same formulas (skia src/core/SkDrawShadowInfo.h, src/gpu/ganesh/SurfaceDrawContext.cpp
// drawFastShadow, src/gpu/ganesh/ops/ShadowRRectOp.cpp), and Flutter draws the result as an image.
// An approximation, measured: against the original's popup the band below matches (29 against 30 levels at the edge), the sides
// come out about 3 times darker (23 against 7). Something of Android's shadow (HWUI's light per window, the falloff) is not modelled.
import 'dart:async';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

import 'platform.dart';
import 'px.dart';

/// Where the Flutter view sits on the screen (px) and the screen's width: the light is in screen coordinates.
class Screen {
  static double viewLeft = 0, viewTop = 0, displayWidth = 1080;

  static bool loaded = false;

  static Future<void> load() async {
    final m = await Platform.call<List<Object?>>('viewOrigin');
    if (m == null) return;
    loaded = true;
    viewLeft = (m[0]! as num).toDouble();
    viewTop = (m[1]! as num).toDouble();
    displayWidth = (m[2]! as num).toDouble();
  }
}

double _falloff(double t) {
  // the 128-texel falloff texture, linearly filtered: values[i] = round((exp(-4 d^2) - 0.018) * 255), d = 1 - i / 127
  final x = (t.clamp(0.0, 1.0) * 128 - 0.5).clamp(0.0, 127.0);
  final i = x.floor(), j = math.min(127, i + 1);
  double v(int k) {
    final d = 1 - k / 127;
    return ((math.exp(-4 * d * d) - 0.018) * 255).roundToDouble();
  }

  return (v(i) + (v(j) - v(i)) * (x - i)) / 255;
}

/// One ShadowRRectOp: a (round) rect [l, t, r, b] with corner radius [radius] (already outset to the penumbra's border), blur
/// width [blur]; [circle] for a circle. Returns the coverage at the pixel centre (px, py).
double _coverage(double px, double py, double l, double t, double r, double b, double radius, double blur, bool circle) {
  if (circle) {
    // fillInCircleVerts: distanceCorrection = outerRadius / blurRadius, d = distance from the centre / outerRadius
    final cx = (l + r) / 2, cy = (t + b) / 2, rad = (r - l) / 2;
    final d = math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy)) / rad;
    if (d > 1) return 0;
    return _falloff((1 - d) * rad / blur);
  }
  var u = math.max(radius, blur); // umbraInset
  u = math.min(u, 0.5 * math.min(r - l, b - t));
  final z = u / blur; // distanceCorrection
  if (px < l || px > r || py < t || py > b) return 0;
  // the corner squares (u x u) use the fan of ShadowRRectOp::fillInRRectVerts; the edges interpolate from 0 inside to 1 outside
  final inX = px >= l + u && px <= r - u;
  final inY = py >= t + u && py <= b - u;
  double d;
  if (inX && inY) {
    d = 0;
  } else if (inX) {
    d = py < t + u ? (t + u - py) / u : (py - (b - u)) / u;
  } else if (inY) {
    d = px < l + u ? (l + u - px) / u : (px - (r - u)) / u;
  } else {
    // a corner: map it to the top-left one (the offsets only matter by their length)
    final qx = px < l + u ? px - l : r - px;
    final qy = py < t + u ? py - t : b - py;
    d = _cornerD(qx, qy, u, radius);
  }
  return _falloff(z * (1 - d));
}

/// The top-left corner fan of ShadowRRectOp (corner at 0,0, inner point at (u, u)), interpolated offset length at (x, y).
double _cornerD(double x, double y, double u, double R) {
  final ov = Offset(R - u, -R - u);
  final on = ov / ov.distance;
  final denom = math.sqrt2 * (R - u) - R;
  final dv = denom == 0 ? 0.0 : u / denom;
  final pts = <(Offset, Offset)>[
    (Offset(u, u), Offset.zero), // 0 inner
    (Offset(0, u), const Offset(0, -1)), // 1
    (Offset(0, R), on), // 2
    (Offset.zero, Offset(dv, dv)), // 3
    (Offset(R, 0), on), // 4
    (Offset(u, 0), const Offset(0, -1)), // 5
  ];
  final p = Offset(x, y);
  for (var k = 1; k <= 4; k++) {
    final a = pts[0], b = pts[k], c = pts[k + 1];
    final w = _bary(p, a.$1, b.$1, c.$1);
    if (w != null) {
      final o = a.$2 * w.$1 + b.$2 * w.$2 + c.$2 * w.$3;
      return o.distance;
    }
  }
  return 1;
}

(double, double, double)? _bary(Offset p, Offset a, Offset b, Offset c) {
  final den = (b.dy - c.dy) * (a.dx - c.dx) + (c.dx - b.dx) * (a.dy - c.dy);
  if (den.abs() < 1e-9) return null;
  final w1 = ((b.dy - c.dy) * (p.dx - c.dx) + (c.dx - b.dx) * (p.dy - c.dy)) / den;
  final w2 = ((c.dy - a.dy) * (p.dx - c.dx) + (a.dx - c.dx) * (p.dy - c.dy)) / den;
  final w3 = 1 - w1 - w2;
  const e = -1e-6;
  return w1 >= e && w2 >= e && w3 >= e ? (w1, w2, w3) : null;
}

class _Op {
  _Op(this.l, this.t, this.r, this.b, this.radius, this.blur, this.alpha, this.circle);
  final double l, t, r, b, radius, blur, alpha;
  final bool circle;
}

/// Ambient and spot ops of drawFastShadow for an occluder at [rect] (device px in the Flutter view), corner [radius] px, height
/// [z] px. Light from the display's top centre.
List<_Op> _ops(Rect rect, double radius, double z, bool circle) {
  final lightX = Screen.displayWidth / 2 - Screen.viewLeft;
  final lightY = 0 - Screen.viewTop;
  final lightZ = 500 * dpr, lightR = 800 * dpr;
  // ambient
  final inset = math.min(z * (1 / 128) * 64, 300 * (1 / 128) * 64);
  final recip = 1 + math.max(z / 128, 0);
  final aBlur = inset * recip;
  final a = rect.inflate(inset);
  // spot
  final zRatio = (z / (lightZ - z)).clamp(0.0, 0.95);
  final sBlur = lightR * zRatio;
  final scale = (lightZ / (lightZ - z)).clamp(1.0, 1.95);
  final s = Rect.fromLTRB(
    rect.left * scale - zRatio * lightX,
    rect.top * scale - zRatio * lightY,
    rect.right * scale - zRatio * lightX,
    rect.bottom * scale - zRatio * lightY,
  ).inflate(sBlur);
  return [
    _Op(a.left, a.top, a.right, a.bottom, radius + inset, aBlur, 0.039, circle),
    _Op(s.left, s.top, s.right, s.bottom, radius * scale + sBlur, 2 * sBlur, 0.19, circle),
  ];
}

final _cache = <String, (ui.Image, Offset)>{};

/// The shadow image (black, premultiplied by coverage: ambient, then spot over it) and its top-left in device px.
Future<(ui.Image, Offset)> shadowImage(Rect rect, double radius, double z, bool circle) async {
  // asked when the first shadow is drawn: the window is laid out by then (before it, its position on the screen is 0, 0)
  if (!Screen.loaded) await Screen.load();
  // numbers, not objects: a release build's Rect.toString() is "Instance of 'Rect'", which made every rect one key (PORT-LOG 24)
  final key = [rect.left, rect.top, rect.right, rect.bottom, radius, z, circle, Screen.viewTop].join('|');
  final hit = _cache[key];
  if (hit != null) return hit;
  final ops = _ops(rect, radius, z, circle);
  var bounds = Rect.fromLTRB(
    ops[0].l,
    ops[0].t,
    ops[0].r,
    ops[0].b,
  ).expandToInclude(Rect.fromLTRB(ops[1].l, ops[1].t, ops[1].r, ops[1].b));
  bounds = Rect.fromLTRB(
    bounds.left.floorToDouble(),
    bounds.top.floorToDouble(),
    bounds.right.ceilToDouble(),
    bounds.bottom.ceilToDouble(),
  );
  final w = bounds.width.toInt(), h = bounds.height.toInt();
  final px = Uint8List(w * h * 4);
  for (var y = 0; y < h; y++) {
    final cy = bounds.top + y + 0.5;
    for (var x = 0; x < w; x++) {
      final cx = bounds.left + x + 0.5;
      var alpha = 0.0;
      for (final o in ops) {
        final c = _coverage(cx, cy, o.l, o.t, o.r, o.b, o.radius, o.blur, o.circle);
        final a = (o.alpha * 255).round() / 255 * c; // 8-bit shadow colours (GrColor)
        alpha = a + alpha * (1 - a);
      }
      px[(y * w + x) * 4 + 3] = (alpha * 255).round();
    }
  }
  final img = await _decode(px, w, h);
  return _cache[key] = (img, bounds.topLeft);
}

Future<ui.Image> _decode(Uint8List px, int w, int h) {
  final c = Completer<ui.Image>();
  ui.decodeImageFromPixels(px, w, h, ui.PixelFormat.rgba8888, c.complete);
  return c.future;
}

/// A child with an Android elevation shadow behind it: [radiusDp] corners (0 = rect), or a circle. The child is the opaque occluder.
class ElevationShadow extends SingleChildRenderObjectWidget {
  const ElevationShadow({super.key, required this.elevationDp, this.radiusDp = 0, this.circle = false, super.child});
  final double elevationDp, radiusDp;
  final bool circle;

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderShadow(this);

  @override
  void updateRenderObject(BuildContext context, _RenderShadow r) {
    r.w = this;
    r.markNeedsPaint();
  }
}

class _RenderShadow extends RenderProxyBox {
  _RenderShadow(this.w);
  ElevationShadow w;

  /// The shadow image, its top-left relative to the occluder (device px), and the occluder rect it was computed for.
  (ui.Image, Offset, Rect)? _img;
  Rect? _for;

  @override
  void paint(PaintingContext context, Offset offset) {
    // the occluder in the view's device pixels
    final g = localToGlobal(Offset.zero);
    final dev = Rect.fromLTWH(
      (g.dx * dpr).roundToDouble(),
      (g.dy * dpr).roundToDouble(),
      (size.width * dpr).roundToDouble(),
      (size.height * dpr).roundToDouble(),
    );
    if (_for != dev) {
      _for = dev;
      shadowImage(dev, w.radiusDp * dpr, w.elevationDp * dpr, w.circle).then((v) {
        if (attached && _for == dev) {
          _img = (v.$1, v.$2 - dev.topLeft, dev);
          markNeedsPaint();
        }
      });
    }
    final img = _img;
    // drawn relative to the occluder, so a shadow never shows away from its view while a newer one is computed
    if (img != null && img.$3.size == dev.size) {
      final c = context.canvas;
      c.save();
      c.translate(offset.dx, offset.dy);
      c.scale(1 / dpr);
      c.drawImage(img.$1, img.$2, Paint());
      c.restore();
    }
    super.paint(context, offset);
  }
}
