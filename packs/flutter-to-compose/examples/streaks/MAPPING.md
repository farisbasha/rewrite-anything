# Streaks: Flutter to Jetpack Compose, mapping

Original: lenivalestevao/flutter-habit-tracker at 1a7bcfa0 (MIT, `LICENSE-original`). Rules: `packs/flutter-to-compose/mappings/`.

## Files

| Original (`lib/`) | Port (`app/src/main/kotlin/dev/rewriteanything/streaks/`) |
|---|---|
| `main.dart` (MaterialApp, light and dark theme, themeMode system) | `MainActivity.kt`, `Theme.kt` (`C`, both colour tables) |
| `core/theme.dart` | `Theme.kt` (`C`, `palette`, `Role`) |
| `features/shell.dart` (NavigationBar below 840 dp, NavigationRail from 840 dp) | `Screens.kt` (`App`), `Widgets.kt` (`NavigationBar`, `NavigationRail`) |
| `features/today/today_screen.dart` | `Screens.kt` (`TodayScreen`, `Summary`, `WeekStrip`, `HabitTile`) |
| `features/stats/stats_screen.dart` | `Screens.kt` (`StatsScreen`) |
| `features/habit/habit_detail_screen.dart` (with the delete dialog) | `Screens.kt` (`HabitScreen`, `DeleteDialog`) |
| `features/habit/add_habit_sheet.dart` | `Screens.kt` (`NewHabitSheet`) |
| `core/widgets.dart`, `core/charts.dart` | `Widgets.kt` (`CheckCircle`, `ProgressRing`, `Heatmap`, `MiniBars`, ...) |
| `data/habit_store.dart`, `data/models.dart` | `Store.kt` |

## Features

| Feature of the original | Port |
|---|---|
| Today, Stats, habit detail, New habit sheet | ported; the four registered states pass (`../../proof/README.md`) |
| Light and dark theme following the system | ported (`C.dark` from `isSystemInDarkTheme()`); dark not compared |
| NavigationRail at 840 dp and wider | ported (`NavigationRail`); not compared |
| Delete confirmation dialog | ported (`DeleteDialog`: barrier, Cancel, Delete); not compared |
| Implicit animations: ring 600 ms easeOutCubic, check pop 220 ms easeOutBack, bars 500 ms easeOutCubic | ported; each starts at its end value like the original, so only a change animates; not compared |
| Sheet (250 / 200 ms, legacyDecelerate) and dialog (150 ms fade) transitions | ported; not compared |
| Page transition of the habit page (PredictiveBackPageTransitionsBuilder) | not ported: the page appears at once |
| Ink ripples | not ported |

The capture mode (`-PrwaProof`) only changes what `../../proof/README.md` lists; a product build leaves it off.
