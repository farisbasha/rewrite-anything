// Android's elevation shadow (shadow.dart): the spot shadow of a popup at the top of the screen sits only slightly below it, as
// a point light at the display's top centre puts it; a FAB near the bottom gets a long one.
import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:minimaltodo_flutter/px.dart' as px;
import 'package:minimaltodo_flutter/shadow.dart';

Future<List<int>> column(ui.Image img, int x) async {
  final d = (await img.toByteData(format: ui.ImageByteFormat.rawRgba))!;
  return [for (var y = 0; y < img.height; y++) d.getUint8((y * img.width + x) * 4 + 3)];
}

void main() {
  testWidgets('popup shadow: darkest at the bottom edge, fading over the spot blur', (t) async {
    px.dpr = 2.625;
    Screen.viewTop = 63;
    await t.runAsync(() async {
      const r = Rect.fromLTRB(555, 10, 1069, 262);
      final (img, at) = await shadowImage(r, 2 * 2.625, 16 * 2.625, false);
      final col = await column(img, (800 - at.dx).toInt());
      final below = [for (var y = 262; y < 262 + 60; y++) col[(y - at.dy).toInt()]];
      final rowY = (137 - at.dy).toInt();
      final d = (await img.toByteData(format: ui.ImageByteFormat.rawRgba))!;
      // ignore: avoid_print
      print('left: ${[for (var x = 554; x > 480; x--) d.getUint8((rowY * img.width + (x - at.dx).toInt()) * 4 + 3)].join(' ')}');
      // ignore: avoid_print
      print('below the popup: ${below.take(40).join(' ')}');
      expect(below.first, greaterThan(20));
      expect(below.last, lessThan(10));
    });
  });
}
