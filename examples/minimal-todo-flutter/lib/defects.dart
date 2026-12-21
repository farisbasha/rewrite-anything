/// Planted defects for the proof (PREREG.md, defects.json). Built only with `RWA_DEFECT=<id> ./build.sh` (a Dart define); the
/// faithful build has an empty id and none of these branches is taken. They exist to show that the proof catches a wrong port.
class Defect {
  Defect._();
  static const id = String.fromEnvironment('RWA_DEFECT');
  static bool on(String d) => id == d;
}
