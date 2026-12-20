import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

import 'drawables.dart';
import 'platform.dart';
import 'px.dart' as px;
import 'screens/about.dart';
import 'screens/edit.dart';
import 'screens/list.dart';
import 'screens/reminder.dart';
import 'screens/settings.dart';
import 'store.dart';
import 'view_text.dart';

/// One Flutter app for the original's MainActivity, AddToDoActivity, SettingsActivity, AboutActivity and ReminderActivity. The
/// launcher opens the list; the proof opens a screen with `am start --es RwaRoute <route>` (the routes of the original's route hook):
/// `/`, `/menu`, `/add`, `/edit?id=`, `/date?id=`, `/settings`, `/about`, `/reminder?id=`. A deep-linked screen other than the list
/// opens alone, as the route hook starts its activity alone.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  FlutterError.onError = (d) => debugPrint('RWA_FLUTTER_ERROR ${d.exceptionAsString()}\n${d.stack}');
  // keep the accessibility tree on, so `uiautomator dump` (and screen readers) see every node
  SemanticsBinding.instance.ensureSemantics();
  // the view's devicePixelRatio can still be 1.0 before the first frame: ask the platform for its density
  px.dpr = await Platform.call<double>('density') ?? WidgetsBinding.instance.platformDispatcher.views.first.devicePixelRatio;
  await Drawables.load(px.dpr);
  final store = await Store.open();
  // text the first frame needs to place other views (label heights, line boxes without font padding): measured before it
  await TextLayouts.instance.preload([
    for (final size in [14.0, 18.0, 30.0, 100.0])
      TextRequest(text: 'X', sizePx: textPx(size, px.dpr), face: Face.regular, widthPx: -1, exact: false, includePad: false),
    for (final hint in ['Title', 'Name', 'Description'])
      TextRequest(text: hint, sizePx: textPx(14, px.dpr), face: Face.regular, widthPx: -1, exact: false, includePad: false),
    TextRequest(text: '', sizePx: textPx(14, px.dpr), face: Face.regular, widthPx: -1, exact: false),
  ]);
  runApp(MinimalApp(store: store));
}

class StoreScope extends InheritedNotifier<Store> {
  const StoreScope({super.key, required Store store, required super.child}) : super(notifier: store);
  static Store of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<StoreScope>()!.notifier!;
}

class MinimalApp extends StatelessWidget {
  const MinimalApp({super.key, required this.store, this.initialRoute});
  final Store store;

  /// Tests: open this route instead of the platform's.
  final String? initialRoute;

  static Route<void> page(Widget child, {String? name}) => PageRouteBuilder<void>(
    settings: RouteSettings(name: name),
    transitionDuration: Duration.zero,
    reverseTransitionDuration: Duration.zero,
    pageBuilder: (_, _, _) => child,
  );

  static List<Route<void>> routesFor(String route) {
    final uri = Uri.parse(route.startsWith('/') ? route : '/$route');
    final path = uri.pathSegments.isEmpty ? '' : uri.pathSegments.first;
    final id = uri.queryParameters['id'] ?? '';
    return [
      switch (path) {
        'menu' => page(const ListScreen(openMenu: true), name: '/'),
        'add' => page(const EditScreen(), name: '/add'),
        'edit' => page(EditScreen(id: id), name: '/edit'),
        'date' => page(EditScreen(id: id, openPicker: true), name: '/edit'),
        'settings' => page(const SettingsScreen(), name: '/settings'),
        'about' => page(const AboutScreen(), name: '/about'),
        'reminder' => page(ReminderScreen(id: id), name: '/reminder'),
        _ => page(const ListScreen(), name: '/'),
      },
    ];
  }

  @override
  Widget build(BuildContext context) => StoreScope(
    store: store,
    // a layout that arrives after the first frame rebuilds the views that place others by it
    child: TextLayoutsScope(
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'Minimal',
        theme: ThemeData(useMaterial3: false, splashFactory: NoSplash.splashFactory),
        onGenerateInitialRoutes: (r) => routesFor(initialRoute ?? r),
        onGenerateRoute: (s) => routesFor(s.name ?? '/').first,
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.noScaling),
          child: child!,
        ),
      ),
    ),
  );
}

/// The original's keyboard and window calls, made where its activities make them.
class Ime {
  static Future<void> forceShow() => Platform.imeForceShow();
  static Future<void> hide() => Platform.imeHide();
}
