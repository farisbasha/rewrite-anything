// LinearLayout in Flutter, with LinearLayout's own integer arithmetic (frameworks/base LinearLayout.java measureVertical /
// measureHorizontal / layoutVertical / layoutHorizontal). Flutter's Column and Row keep fractional sizes and centre with a
// fractional offset; a View works in whole pixels and divides with integer division, so the two put a child one pixel apart
// whenever the leftover is odd, and weighted shares differ by the rounding of each share (packs/android-views-to-flutter/mappings/
// layout.md, layout.01 to layout.05). All arithmetic here is in device pixels.
import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// A child's `layout_width` / `layout_height`: match_parent, wrap_content, a dimension (px) or `0dp` with a weight.
sealed class Dim {
  const Dim();
}

class Match extends Dim {
  const Match();
}

class Wrap extends Dim {
  const Wrap();
}

class Px extends Dim {
  const Px(this.px);
  final int px;
}

const match = Match();
const wrap = Wrap();

enum G { start, center, end }

/// The child's LinearLayout.LayoutParams. Margins in px (read with getDimensionPixelSize: dp rounded).
class LP extends ParentDataWidget<_LinearData> {
  const LP({
    super.key,
    this.width = wrap,
    this.height = wrap,
    this.weight = 0,
    this.margin = EdgeInsets.zero,
    this.gravity,
    required super.child,
  });
  final Dim width, height;
  final double weight;
  final EdgeInsets margin;

  /// `layout_gravity` on the cross axis; null = the parent's gravity.
  final G? gravity;

  @override
  void applyParentData(RenderObject r) {
    final d = r.parentData! as _LinearData;
    d
      ..width = width
      ..height = height
      ..weight = weight
      ..margin = margin
      ..gravity = gravity;
    r.parent?.markNeedsLayout();
  }

  @override
  Type get debugTypicalAncestorWidgetClass => Linear;
}

class _LinearData extends ContainerBoxParentData<RenderBox> {
  Dim width = wrap, height = wrap;
  double weight = 0;
  EdgeInsets margin = EdgeInsets.zero;
  G? gravity;
}

/// `LinearLayout`: [vertical] orientation, `gravity` as [main] (along the orientation) and [cross], `padding` in px,
/// `baselineAligned` (default true, horizontal only). Children are [LP] widgets (a plain widget is wrap_content x wrap_content).
class Linear extends MultiChildRenderObjectWidget {
  const Linear({
    super.key,
    required this.vertical,
    this.main = G.start,
    this.cross = G.start,
    this.padding = EdgeInsets.zero,
    this.baselineAligned = true,
    super.children,
  });
  final bool vertical, baselineAligned;
  final G main, cross;
  final EdgeInsets padding;

  @override
  RenderLinear createRenderObject(BuildContext context) =>
      RenderLinear(vertical, main, cross, padding, baselineAligned, MediaQuery.devicePixelRatioOf(context));

  @override
  void updateRenderObject(BuildContext context, RenderLinear r) {
    r
      ..vertical = vertical
      ..main = main
      ..cross = cross
      ..padding = padding
      ..baselineAligned = baselineAligned
      ..dpr = MediaQuery.devicePixelRatioOf(context)
      ..markNeedsLayout();
  }
}

class RenderLinear extends RenderBox
    with ContainerRenderObjectMixin<RenderBox, _LinearData>, RenderBoxContainerDefaultsMixin<RenderBox, _LinearData> {
  RenderLinear(this.vertical, this.main, this.cross, this.padding, this.baselineAligned, this.dpr);
  bool vertical, baselineAligned;
  G main, cross;
  EdgeInsets padding;
  double dpr;

  @override
  void setupParentData(RenderBox child) {
    if (child.parentData is! _LinearData) child.parentData = _LinearData();
  }

  int _px(double logical) => (logical * dpr).round();
  double _lg(int px) => px / dpr;

  List<RenderBox> get _kids {
    final out = <RenderBox>[];
    var c = firstChild;
    while (c != null) {
      out.add(c);
      c = childAfter(c);
    }
    return out;
  }

  /// Constraints for one side of a child: an exact size, or up to [avail] px (wrap), or exactly [avail] (match).
  (double, double) _side(Dim d, int avail, {int? forced}) {
    if (forced != null) return (_lg(forced), _lg(forced));
    return switch (d) {
      Px(:final px) => (_lg(px), _lg(px)),
      Match() => (_lg(math.max(0, avail)), _lg(math.max(0, avail))),
      Wrap() => (0.0, avail < 0 ? double.infinity : _lg(math.max(0, avail))),
    };
  }

  int _mStart(_LinearData d) => _px(vertical ? d.margin.top : d.margin.left);
  int _mEnd(_LinearData d) => _px(vertical ? d.margin.bottom : d.margin.right);
  int _cStart(_LinearData d) => _px(vertical ? d.margin.left : d.margin.top);
  int _cEnd(_LinearData d) => _px(vertical ? d.margin.right : d.margin.bottom);

  @override
  void performLayout() {
    final kids = _kids;
    final padMain0 = _px(vertical ? padding.top : padding.left);
    final padMain1 = _px(vertical ? padding.bottom : padding.right);
    final padCross0 = _px(vertical ? padding.left : padding.top);
    final padCross1 = _px(vertical ? padding.right : padding.bottom);
    final maxMain = vertical ? constraints.maxHeight : constraints.maxWidth;
    final maxCross = vertical ? constraints.maxWidth : constraints.maxHeight;
    final mainSize = maxMain.isFinite ? _px(maxMain) : -1;
    final crossAvail = maxCross.isFinite ? _px(maxCross) - padCross0 - padCross1 : -1;
    final sizes = <RenderBox, (int, int)>{};

    void measure(RenderBox c, {int? forcedMain}) {
      final d = c.parentData! as _LinearData;
      final crossDim = vertical ? d.width : d.height;
      final mainDim = vertical ? d.height : d.width;
      final cross = _side(crossDim, crossAvail < 0 ? -1 : crossAvail - _cStart(d) - _cEnd(d));
      final main = _side(mainDim, mainSize < 0 ? -1 : mainSize - padMain0 - padMain1 - _mStart(d) - _mEnd(d), forced: forcedMain);
      final bc = vertical
          ? BoxConstraints(minWidth: cross.$1, maxWidth: cross.$2, minHeight: main.$1, maxHeight: main.$2)
          : BoxConstraints(minWidth: main.$1, maxWidth: main.$2, minHeight: cross.$1, maxHeight: cross.$2);
      c.layout(bc, parentUsesSize: true);
      final s = c.size;
      sizes[c] = vertical ? (_px(s.height), _px(s.width)) : (_px(s.width), _px(s.height));
    }

    // 1. children without a weight (or with a size), wrap_content first: LinearLayout.measureVertical's first pass
    var total = 0;
    var weightSum = 0.0;
    for (final c in kids) {
      final d = c.parentData! as _LinearData;
      final mainDim = vertical ? d.height : d.width;
      final zeroWeighted = d.weight > 0 && mainDim is Px && mainDim.px == 0;
      if (d.weight > 0) weightSum += d.weight;
      if (zeroWeighted) {
        total += _mStart(d) + _mEnd(d);
        continue;
      }
      measure(c);
      total += sizes[c]!.$1 + _mStart(d) + _mEnd(d);
    }
    // 2. the space left is shared in order: share = (int)(weight * delta / weightSum), the rest carried on
    var delta = (mainSize < 0 ? total : mainSize - padMain0 - padMain1) - total;
    if (weightSum > 0 && mainSize >= 0) {
      for (final c in kids) {
        final d = c.parentData! as _LinearData;
        if (d.weight <= 0) continue;
        final share = (d.weight * delta / weightSum).toInt();
        weightSum -= d.weight;
        delta -= share;
        final mainDim = vertical ? d.height : d.width;
        final had = mainDim is Px && mainDim.px == 0 ? 0 : sizes[c]!.$1;
        measure(c, forcedMain: math.max(0, had + share));
      }
      total = 0;
      for (final c in kids) {
        final d = c.parentData! as _LinearData;
        total += sizes[c]!.$1 + _mStart(d) + _mEnd(d);
      }
    }
    // the cross size: the largest child (wrap) or the constraint
    var crossMax = 0;
    var maxAscent = -1, maxDescent = -1;
    final baselines = <RenderBox, int>{};
    for (final c in kids) {
      final d = c.parentData! as _LinearData;
      crossMax = math.max(crossMax, sizes[c]!.$2 + _cStart(d) + _cEnd(d));
      if (!vertical && baselineAligned && d.height is! Match) {
        final b = c.getDistanceToBaseline(TextBaseline.alphabetic, onlyReal: true);
        if (b != null) {
          final bp = _px(b);
          baselines[c] = bp;
          maxAscent = math.max(maxAscent, bp);
          maxDescent = math.max(maxDescent, sizes[c]!.$2 - bp);
        }
      }
    }
    if (maxAscent >= 0) crossMax = math.max(crossMax, maxAscent + maxDescent);
    final crossSize = constraints.hasTightWidth && vertical || constraints.hasTightHeight && !vertical
        ? _px(maxCross)
        : (maxCross.isFinite ? math.min(_px(maxCross), crossMax + padCross0 + padCross1) : crossMax + padCross0 + padCross1);
    final mainOut = mainSize >= 0 && (vertical ? constraints.hasTightHeight : constraints.hasTightWidth)
        ? mainSize
        : (mainSize >= 0 ? math.min(mainSize, total + padMain0 + padMain1) : total + padMain0 + padMain1);
    size = vertical
        ? constraints.constrain(Size(_lg(crossSize), _lg(mainOut)))
        : constraints.constrain(Size(_lg(mainOut), _lg(crossSize)));
    final mainFinal = vertical ? _px(size.height) : _px(size.width);
    final crossFinal = vertical ? _px(size.width) : _px(size.height);

    // 3. place: major gravity with integer division (layoutVertical: childTop = paddingTop + (bottom - top - mTotalLength) / 2)
    var pos = switch (main) {
      G.start => padMain0,
      G.center => padMain0 + (mainFinal - padMain0 - padMain1 - total) ~/ 2,
      G.end => mainFinal - padMain1 - total,
    };
    final crossSpace = crossFinal - padCross0 - padCross1;
    for (final c in kids) {
      final d = c.parentData! as _LinearData;
      pos += _mStart(d);
      final (m, x) = sizes[c]!;
      final g = d.gravity ?? cross;
      int at;
      if (baselines.containsKey(c) && g == G.start) {
        at = padCross0 + _cStart(d) + maxAscent - baselines[c]!;
      } else {
        at = switch (g) {
          G.start => padCross0 + _cStart(d),
          G.center => padCross0 + (crossSpace - x) ~/ 2 + _cStart(d) - _cEnd(d),
          G.end => crossFinal - padCross1 - x - _cEnd(d),
        };
      }
      d.offset = vertical ? Offset(_lg(at), _lg(pos)) : Offset(_lg(pos), _lg(at));
      pos += m + _mEnd(d);
    }
  }

  @override
  double? computeDistanceToActualBaseline(TextBaseline baseline) => defaultComputeDistanceToFirstActualBaseline(baseline);

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) => defaultHitTestChildren(result, position: position);

  @override
  void paint(PaintingContext context, Offset offset) => defaultPaint(context, offset);
}

/// A FrameLayout child with `layout_gravity`: one child centred with integer division, (space - child) / 2 (layout.04).
class FloorCenter extends SingleChildRenderObjectWidget {
  const FloorCenter({super.key, this.horizontal = true, this.vertical = true, super.child});
  final bool horizontal, vertical;

  @override
  RenderObject createRenderObject(BuildContext context) =>
      _RenderFloorCenter(horizontal, vertical, MediaQuery.devicePixelRatioOf(context));

  @override
  void updateRenderObject(BuildContext context, _RenderFloorCenter r) {
    r
      ..h = horizontal
      ..v = vertical
      ..dpr = MediaQuery.devicePixelRatioOf(context)
      ..markNeedsLayout();
  }
}

class _RenderFloorCenter extends RenderShiftedBox {
  _RenderFloorCenter(this.h, this.v, this.dpr) : super(null);
  bool h, v;
  double dpr;

  @override
  void performLayout() {
    final c = child!;
    c.layout(constraints.loosen(), parentUsesSize: true);
    // a box with gravity wraps its content unless its own size is fixed
    size = constraints.constrain(c.size);
    final w = (size.width * dpr).round(), cw = (c.size.width * dpr).round();
    final hh = (size.height * dpr).round(), ch = (c.size.height * dpr).round();
    (c.parentData! as BoxParentData).offset = Offset(h ? ((w - cw) ~/ 2) / dpr : 0, v ? ((hh - ch) ~/ 2) / dpr : 0);
  }
}
