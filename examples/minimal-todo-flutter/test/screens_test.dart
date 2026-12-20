// Every route of the port builds and lays out without an exception (no Android side: text falls back to Flutter's layout).
// Run: flutter test (in this folder).
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:minimaltodo_flutter/drawables.dart';
import 'package:minimaltodo_flutter/linear.dart';
import 'package:minimaltodo_flutter/main.dart';
import 'package:minimaltodo_flutter/px.dart' as px;
import 'package:minimaltodo_flutter/screens/date_picker.dart';
import 'package:minimaltodo_flutter/store.dart';
import 'package:minimaltodo_flutter/view_text.dart';

const id1 = '6f1c2a3e-0b7d-4a51-9f3e-1a2b3c4d5e01';
const id3 = '6f1c2a3e-0b7d-4a51-9f3e-1a2b3c4d5e03';

List<ToDo> fixture() => [
  ToDo(
    text: 'Buy groceries for the week',
    description: 'Milk',
    hasReminder: true,
    date: DateTime(2030, 3, 14, 18, 30).millisecondsSinceEpoch,
    color: 0xff7986cb,
    id: id1,
  ),
  const ToDo(text: 'Call the dentist about moving the appointment to next week', color: 0xff4db6ac, id: 'b'),
  ToDo(
    text: 'Water the plants',
    hasReminder: true,
    date: DateTime(2030, 3, 15, 8).millisecondsSinceEpoch,
    color: 0xff81c784,
    id: id3,
  ),
];

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    TextLayouts.useFlutterFallback = true;
    px.dpr = 2.625;
    await Drawables.load(2.625);
  });

  for (final route in ['/', '/menu', '/add', '/edit?id=$id1', '/date?id=$id1', '/settings', '/about', '/reminder?id=$id3']) {
    for (final dark in [false, true]) {
      testWidgets('route $route ${dark ? 'dark' : 'light'}', (t) async {
        t.view.devicePixelRatio = 2.625;
        t.view.physicalSize = const Size(1080, 1857);
        addTearDown(t.view.reset);
        await t.pumpWidget(
          MinimalApp(
            store: Store(null, 'test', items: fixture(), dark: dark),
            initialRoute: route,
          ),
        );
        await t.pump(const Duration(milliseconds: 400));
        await t.pump(const Duration(milliseconds: 400));
        expect(t.takeException(), isNull);
        if (route.startsWith('/date')) expect(find.byType(MinimalDatePicker), findsOneWidget);
        if (route.startsWith('/menu')) expect(find.text('Settings', findRichText: true), findsNothing);
      });
    }
  }

  testWidgets('LinearLayout shares weighted space like LinearLayout.measureVertical', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(100, 101);
    addTearDown(t.view.reset);
    px.dpr = 1;
    final a = GlobalKey(), b = GlobalKey();
    await t.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: Linear(
          vertical: true,
          children: [
            LP(
              width: match,
              height: const Px(0),
              weight: .5,
              child: SizedBox(key: a),
            ),
            LP(
              width: match,
              height: const Px(0),
              weight: 1.5,
              child: SizedBox(key: b),
            ),
          ],
        ),
      ),
    );
    // (int)(.5 * 101 / 2) = 25, the rest (76) to the second
    expect(t.getSize(find.byKey(a)).height, 25);
    expect(t.getSize(find.byKey(b)).height, 76);
    px.dpr = 2.625;
  });
}
