@Tags(['look'])
library;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:minimaltodo_flutter/drawables.dart';
import 'package:minimaltodo_flutter/main.dart';
import 'package:minimaltodo_flutter/px.dart' as px;
import 'package:minimaltodo_flutter/store.dart';
import 'package:minimaltodo_flutter/view_text.dart';

import 'screens_test.dart' show fixture;

void main() {
  testWidgets('look push edit from list', (t) async {
    TextLayouts.useFlutterFallback = true;
    px.dpr = 2.625;
    await t.runAsync(() => Drawables.load(2.625));
    t.view.devicePixelRatio = 2.625;
    t.view.physicalSize = const Size(1080, 1857);
    addTearDown(t.view.reset);
    await t.pumpWidget(RepaintBoundary(child: MinimalApp(store: Store(null, 'test', items: fixture()), initialRoute: '/')));
    for (var i = 0; i < 5; i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 300)));
      await t.pump(const Duration(milliseconds: 100));
    }
    await t.tapAt(const Offset(200, 140));
    for (var i = 0; i < 5; i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 300)));
      await t.pump(const Duration(milliseconds: 100));
    }
    await expectLater(find.byType(RepaintBoundary).first, matchesGoldenFile('look/push-edit.png'));
  });
}
