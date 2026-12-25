**Feature coverage (read every number above with this).** Compared with the Flutter original:
- Compose: no known missing features; dark mode, the tablet rail and the delete dialog are ported but not covered by the
  proof (since #1169, with the animations: ring, check pop, 7-day bars, sheet and dialog). The page transition and ink
  ripples are not ported (packs/flutter-to-compose/examples/streaks/MAPPING.md).
- SwiftUI: no known missing features; dark mode, the tablet rail and the delete dialog are ported but not covered by the
  proof (since #1181, with the animations). The Stats screen is in the code but not in the iOS proof
  (packs/flutter-to-swiftui/proof/PREREG.md), so it is not shown to look the same. The page transition is not ported
  (packs/flutter-to-swiftui/examples/streaks/MAPPING.md).
Sources: each port's MAPPING.md and the PREREG.md "Not compared" lists, checked against the port sources.
Note (run 51697266794, 25 Dec): the Compose APK is byte-identical to before #1169 (1034623) while the download moved
(858182 to 865546); unexplained, likely alignment.
