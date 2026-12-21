import 'package:flutter/services.dart';

/// The port's platform channel (android-overlay/.../MainActivity.kt). Facts only: paths, the original's preference files, the
/// keyboard calls the original makes, and text measurements. Nothing drawn by Android comes back.
class Platform {
  Platform._();
  static const channel = MethodChannel('dev.rewriteanything/minimaltodo');

  /// Tests run without the Android side: every call answers null and callers fall back.
  static Future<T?> call<T>(String method, [Map<String, Object?>? args]) async {
    try {
      return await channel.invokeMethod<T>(method, args);
    } on MissingPluginException {
      return null;
    }
  }

  static Future<String?> filesDir() => call<String>('filesDir');
  static Future<String?> packageName() => call<String>('packageName');
  static Future<String?> prefString(String file, String key, String def) async =>
      await call<String>('prefsGetString', {'file': file, 'key': key, 'default': def}) ?? def;
  static Future<void> putPrefString(String file, String key, String value) =>
      call<void>('prefsPutString', {'file': file, 'key': key, 'value': value});
  static Future<bool> prefBool(String file, String key, bool def) async =>
      await call<bool>('prefsGetBool', {'file': file, 'key': key, 'default': def}) ?? def;
  static Future<void> putPrefBool(String file, String key, bool value) =>
      call<void>('prefsPutBool', {'file': file, 'key': key, 'value': value});
  static Future<bool> is24Hour() async => await call<bool>('is24Hour') ?? false;

  /// AddToDoFragment.onViewCreated: `imm.toggleSoftInput(SHOW_FORCED, HIDE_IMPLICIT_ONLY)`.
  static Future<void> imeForceShow() => call<bool>('imeForceShow');

  /// AddToDoFragment.hideKeyboard: `imm.hideSoftInputFromWindow(token, 0)`.
  static Future<void> imeHide() => call<void>('imeHide');

  /// The window mode the system picks for each original activity (none sets windowSoftInputMode): resize for the form, pan otherwise.
  static Future<void> softInput(bool resize) => call<void>('softInput', {'mode': resize ? 'resize' : 'pan'});
}
