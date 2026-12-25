# Streaks: Flutter to SwiftUI, mapping

Original: lenivalestevao/flutter-habit-tracker at 1a7bcfa0 (MIT, `LICENSE-original`). Rules: `packs/flutter-to-swiftui/mappings/`.

## Files

| Original (`lib/`) | Port (`Sources/`) |
|---|---|
| `main.dart` (MaterialApp, light and dark theme, themeMode system) | `App.swift`, `Theme.swift` (`C`, dynamic colours for both tables) |
| `core/theme.dart` | `Theme.swift` (`C`, `palette`, `Role`, `FlutterCurve`) |
| `features/shell.dart` (NavigationBar below 840, NavigationRail from 840) | `App.swift`, `Widgets.swift` (`NavigationBar`, `NavigationRail`) |
| `features/today/today_screen.dart` | `Screens.swift` (`TodayScreen`) |
| `features/stats/stats_screen.dart` | `Screens.swift` (`StatsScreen`) |
| `features/habit/habit_detail_screen.dart` (with the delete dialog) | `Screens.swift` (`HabitScreen`, `DeleteDialog`) |
| `features/habit/add_habit_sheet.dart` | `Screens.swift` (`NewHabitSheet`) |
| `core/widgets.dart`, `core/charts.dart` | `Widgets.swift` (`CheckCircle`, `ProgressRing`, `Heatmap`, ...) |
| `data/habit_store.dart`, `data/models.dart` | `Store.swift` |

## Features

| Feature of the original | Port |
|---|---|
| Today, habit detail, New habit sheet | ported; the three registered states pass (`../../proof/README.md`) |
| Stats | ported; not compared on iOS (`../../proof/PREREG.md`) |
| Light and dark theme following the system | ported (dynamic `UIColor` roles); dark not compared |
| NavigationRail at 840 pt and wider | ported (`NavigationRail`); not compared, and the app is portrait iPhone only |
| Delete confirmation dialog | ported (`DeleteDialog`: barrier, Cancel, Delete); not compared |
| Implicit animations: ring 600 ms easeOutCubic, check pop 220 ms easeOutBack, bars 500 ms easeOutCubic | ported; a change animates, the first build does not, like the original; not compared |
| Sheet (250 / 200 ms, legacyDecelerate) and dialog (150 ms fade) transitions | ported; not compared |
| Page transition of the habit page (CupertinoPageTransitionsBuilder) | not ported: the page appears at once |
| Ink ripples | not ported |

The capture mode (`RWA_PROOF`, on in `build.sh` unless `RWA_PROOF=0`) only changes what `../../proof/PREREG.md` lists.
