import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';

import 'platform.dart';

/// The to-do item of the original (Utility/ToDoItem.java). The JSON keys are the original's, so the original's
/// files/todoitems.json opens unchanged in the port and one seed serves both apps.
@immutable
class ToDo {
  const ToDo({
    required this.text,
    this.description = '',
    this.hasReminder = false,
    this.date,
    this.color = 1677725,
    required this.id,
  });
  final String text, description, id;
  final bool hasReminder;

  /// Milliseconds since the epoch; null = no reminder date.
  final int? date;
  final int color;

  ToDo copyWith({String? text, String? description, bool? hasReminder, int? Function()? date, int? color}) => ToDo(
    text: text ?? this.text,
    description: description ?? this.description,
    hasReminder: hasReminder ?? this.hasReminder,
    date: date != null ? date() : this.date,
    color: color ?? this.color,
    id: id,
  );

  Map<String, Object?> toJson() => {
    'todotext': text,
    'todoreminder': hasReminder,
    'tododescription': description,
    if (date != null) 'tododate': date,
    'todocolor': color,
    'todoidentifier': id,
  };

  static ToDo fromJson(Map<String, Object?> o) => ToDo(
    text: o['todotext']! as String,
    description: (o['tododescription'] ?? '') as String,
    hasReminder: (o['todoreminder'] ?? false) as bool,
    date: (o['tododate'] as num?)?.toInt(),
    color: (o['todocolor']! as num).toInt(),
    id: o['todoidentifier']! as String,
  );
}

/// Storage with the original's file and preference names (StoreRetrieveData, MainFragment, SettingsFragment). The preferences are
/// the original's own SharedPreferences files, read and written through the platform channel: Flutter's shared_preferences plugin
/// keeps its own file (`FlutterSharedPreferences`, keys prefixed `flutter.`), which would not see the original's data.
class Store extends ChangeNotifier {
  Store(this.dir, this.packageName, {List<ToDo>? items, bool dark = false}) : _items = items ?? [], _dark = dark;

  static const filename = 'todoitems.json';
  static const themePreferences = 'com.avjindersekhon.themepref';
  static const themeSaved = 'com.avjindersekhon.savedtheme';
  static const darkTheme = 'com.avjindersekon.darktheme';
  static const lightTheme = 'com.avjindersekon.lighttheme';
  static const nightModeKey = 'NightModePreference';

  final String? dir;
  final String packageName;
  List<ToDo> _items;
  bool _dark;

  List<ToDo> get items => List.unmodifiable(_items);
  bool get dark => _dark;

  static Future<Store> open() async {
    final dir = await Platform.filesDir();
    final pkg = await Platform.packageName() ?? 'dev.rewriteanything.minimaltodo_flutter';
    final dark = await Platform.prefString(themePreferences, themeSaved, lightTheme) == darkTheme;
    final s = Store(dir, pkg, dark: dark);
    s._items = s._load();
    return s;
  }

  File? get _file => dir == null ? null : File('$dir/$filename');

  List<ToDo> _load() {
    final f = _file;
    if (f == null || !f.existsSync()) return [];
    final a = (jsonDecode(f.readAsStringSync()) as List).cast<Map<String, Object?>>();
    final now = DateTime.now().millisecondsSinceEpoch;
    // MainFragment.setAlarms: a reminder date that has passed is dropped when the list loads
    return [
      for (final o in a)
        ToDo.fromJson(o).let((t) => t.hasReminder && t.date != null && t.date! < now ? t.copyWith(date: () => null) : t),
    ];
  }

  void _save() {
    _file?.writeAsStringSync(jsonEncode([for (final t in _items) t.toJson()]));
  }

  /// The send FAB of AddToDoFragment, after its checks: an edited item replaces the one with its id, a new one goes at the end.
  void put(ToDo t) {
    final i = _items.indexWhere((e) => e.id == t.id);
    if (i >= 0) {
      _items[i] = t;
    } else {
      _items.add(t);
    }
    _save();
    notifyListeners();
  }

  /// ReminderFragment's Remove button: the item leaves the list.
  void remove(String id) {
    _items.removeWhere((e) => e.id == id);
    _save();
    notifyListeners();
  }

  /// SettingsFragment: the Night mode checkbox writes the theme preference (and its own key) and recreates the activity.
  Future<void> setDark(bool on) async {
    _dark = on;
    notifyListeners();
    await Platform.putPrefString(themePreferences, themeSaved, on ? darkTheme : lightTheme);
    await Platform.putPrefBool('${packageName}_preferences', nightModeKey, on);
  }
}

extension Let<T> on T {
  R let<R>(R Function(T) f) => f(this);
}

/// ColorGenerator.MATERIAL (TextDrawable, MIT): one of 17 Material colours at random for a new to-do, as MainFragment does.
const materialColors = [
  0xffe57373, 0xfff06292, 0xffba68c8, 0xff9575cd, 0xff7986cb, 0xff64b5f6, 0xff4fc3f7, 0xff4dd0e1, 0xff4db6ac, //
  0xff81c784, 0xffaed581, 0xffff8a65, 0xffd4e157, 0xffffd54f, 0xffffb74d, 0xffa1887f, 0xff90a4ae,
];

int randomMaterialColor() => materialColors[math.Random().nextInt(materialColors.length)].toSigned(32);

/// A random UUID (ToDoItem: UUID.randomUUID()).
String randomId() {
  final r = math.Random.secure();
  final b = List<int>.generate(16, (_) => r.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}
