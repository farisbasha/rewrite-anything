// Local look check (not run in CI): writes PNGs of every route with Flutter's test font, to see the layout. `flutter test test/look_test.dart --update-goldens`
@Tags(['look'])
library;

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:minimaltodo_flutter/drawables.dart';
import 'package:minimaltodo_flutter/main.dart';
import 'package:minimaltodo_flutter/px.dart' as px;
import 'package:minimaltodo_flutter/store.dart';
import 'package:minimaltodo_flutter/view_text.dart';

import 'screens_test.dart' show fixture, id1, id3;

void main() {
  setUpAll(() async {
    TextLayouts.useFlutterFallback = true;
    px.dpr = 2.625;
    await Drawables.load(2.625);
  });
  final routes = {
    'list': '/',
    'menu': '/menu',
    'add': '/add',
    'edit': '/edit?id=$id1',
    'date': '/date?id=$id1',
    'settings': '/settings',
    'about': '/about',
    'reminder': '/reminder?id=$id3',
  };
  for (final e in routes.entries) {
    testWidgets('look ${e.key}', (t) async {
      t.view.devicePixelRatio = 2.625;
      t.view.physicalSize = const Size(1080, 1857);
      addTearDown(t.view.reset);
      await t.pumpWidget(
        RepaintBoundary(
          child: MinimalApp(
            store: Store(null, 'test', items: fixture()),
            initialRoute: e.value,
          ),
        ),
      );
      await t.pump(const Duration(milliseconds: 400));
      await t.pump(const Duration(milliseconds: 400));
      await t.pump(const Duration(seconds: 1));
      await expectLater(find.byType(RepaintBoundary).first, matchesGoldenFile('look/${e.key}.png'));
    });
  }
}
