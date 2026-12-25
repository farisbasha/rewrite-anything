**Feature coverage (read every number above with this).** Compared with the Flutter original:
- Compose: missing only the page transition and the ink ripples; dark mode, the tablet rail and the delete dialog are
  ported but not covered by the proof (packs/flutter-to-compose/examples/streaks/MAPPING.md, since #1169).
- SwiftUI: missing only the page transition and the ink ripples; dark mode, the tablet rail and the delete dialog are ported
  but not covered by the proof; the Stats screen is not in the iOS proof (packs/flutter-to-swiftui/examples/streaks/MAPPING.md,
  since #1181).
Sources: each port's MAPPING.md and the PREREG.md "Not compared" lists, checked against the port sources.
Note (run 51697266794, 25 Dec): the Compose APK is byte-identical to before #1169 (1034623) while the download moved
(858182 to 865546); unexplained, likely alignment.
